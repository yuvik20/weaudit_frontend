import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { message } from 'antd';
import { loginApi, logoutApi, platformLoginApi, type AuthResponse } from '../api/auth';
import { setEncryptedStorage, getEncryptedStorage } from '../services/common/secureStorage';

interface TenantInfo {
  id: number;
  slug: string;
  companyName: string;
}

interface User {
  name: string;
  email: string;
  id: number;
  role: string[];
  tenant: TenantInfo | null;
  scope?: 'tenant' | 'platform';
}

interface DecodedToken {
  user: {
    id: number;
    roles: string[];
    name: string;
  };
  email: string;
  tenant?: {
    id: number;
    slug: string;
    company_name: string;
  };
  scope?: 'tenant' | 'platform';
  exp: number;
  iat: number;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  tenant: TenantInfo | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isReady: boolean;
  login: (email: string, password: string, companySlug?: string) => Promise<void>;
  platformLogin: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  handleSuccessfulAuth: (authData: AuthResponse) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clearAuthStorage = () => {
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith('dateRange_')) localStorage.removeItem(key);
  });

  localStorage.removeItem('authToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('refreshTokenExpiresAt');
  localStorage.removeItem('user');
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('authToken'));
  const [isInitialized, setIsInitialized] = useState(false);
  const [user, setUser] = useState<User | null>(() => {
    const stored = getEncryptedStorage('user') as User | null;
    if (stored?.name && stored?.email) return stored;
    const t = localStorage.getItem('authToken');
    if (t) {
      try {
        const decoded: DecodedToken = jwtDecode(t);
        const roles = decoded.user?.roles ?? [];
        return {
          name: decoded.user?.name ?? 'User',
          email: decoded.email ?? '',
          id: decoded.user?.id ?? 0,
          role: Array.isArray(roles) ? roles : [roles],
          tenant: decoded.tenant ? {
            id: decoded.tenant?.id ?? 0,
            slug: decoded.tenant?.slug ?? '',
            companyName: decoded.tenant?.company_name ?? '',
          } : null,
          scope: decoded.scope ?? 'tenant',
        };
      } catch {
        return stored;
      }
    }
    return stored;
  });
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    try {
      const storedToken = localStorage.getItem('authToken');
      const storedUser = getEncryptedStorage('user') as User | null;

      if (!storedToken) {
        if (isMounted) {
          setToken(null);
          setUser(null);
        }
        return;
      }

      const decoded: DecodedToken = jwtDecode(storedToken);
      const isExpired = typeof decoded.exp === 'number' && decoded.exp * 1000 <= Date.now();

      if (isExpired) {
        clearAuthStorage();
        if (isMounted) {
          setToken(null);
          setUser(null);
        }
        return;
      }

      if (isMounted) {
        setToken(storedToken);
      }

      if (!storedUser?.name || !storedUser?.email) {
        const roles = decoded.user?.roles ?? [];
        if (isMounted) {
          setUser({
            name: decoded.user?.name ?? 'User',
            email: decoded.email ?? '',
            id: decoded.user?.id ?? 0,
            role: Array.isArray(roles) ? roles : [roles],
            tenant: decoded.tenant ? {
              id: decoded.tenant?.id ?? 0,
              slug: decoded.tenant?.slug ?? '',
              companyName: decoded.tenant?.company_name ?? '',
            } : null,
            scope: decoded.scope ?? 'tenant',
          });
        }
      }
    } catch {
      clearAuthStorage();
      if (isMounted) {
        setToken(null);
        setUser(null);
      }
    } finally {
      if (isMounted) {
        setIsInitialized(true);
      }
    }

    return () => {
      isMounted = false;
    };
  }, []);

  const tenant = user?.tenant ?? null;
  const isReady = isInitialized && Boolean(token);

  const logout = useCallback(async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await logoutApi(refreshToken);
      }
    } catch (error) {
      console.warn('Logout API failed, continuing local cleanup.', error);
    } finally {
      clearAuthStorage();
      setToken(null);
      setUser(null);
      navigate('/login');
    }
  }, [navigate]);

  const handleSuccessfulAuth = useCallback(
    (authData: AuthResponse) => {
      if (!authData?.token) {
        message.error('Authentication failed: No token received.');
        throw new Error('Authentication response was missing a token.');
      }

      try {
        const decodedToken: DecodedToken = jwtDecode(authData.token);

        // Normalize role to string[] (backend sends [role]; guard against string or missing)
        const rawRole = authData.role ?? decodedToken.user?.roles;
        const roleArray = Array.isArray(rawRole)
          ? rawRole
          : typeof rawRole === 'string'
            ? [rawRole]
            : (decodedToken.user?.roles ?? ['viewer']);

        const resolvedTenant = authData.tenant || decodedToken.tenant;
        const resolvedCompanyName = authData.tenant?.companyName
          || (resolvedTenant && 'company_name' in resolvedTenant ? resolvedTenant.company_name : undefined)
          || '';
        const userData: User = {
          name: authData.name || decodedToken.user.name,
          email: authData.email || decodedToken.email,
          id: authData.id || decodedToken.user.id,
          role: roleArray,
          tenant: resolvedTenant ? {
            id: authData.tenant?.id || resolvedTenant.id,
            slug: authData.tenant?.slug || resolvedTenant.slug,
            companyName: resolvedCompanyName,
          } : null,
          scope: authData.scope || decodedToken.scope || 'tenant',
        };

        setToken(authData.token);
        setUser(userData);
        localStorage.setItem('authToken', authData.token);
        if (authData.refreshToken) {
          localStorage.setItem('refreshToken', authData.refreshToken);
        } else {
          localStorage.removeItem('refreshToken');
        }
        if (authData.refreshTokenExpiresAt) {
          localStorage.setItem('refreshTokenExpiresAt', authData.refreshTokenExpiresAt);
        } else {
          localStorage.removeItem('refreshTokenExpiresAt');
        }
        setEncryptedStorage('user', userData);
        navigate(userData.scope === 'platform' ? '/platform' : '/dashboard');
      } catch (error) {
        message.error('Failed to process authentication token.');
        console.error('Token decode error:', error);
        clearAuthStorage();
        setToken(null);
        setUser(null);
      }
    },
    [navigate]
  );

  const login = async (email: string, password: string, companySlug?: string) => {
    try {
      const loginData = await loginApi(email, password, companySlug);
      handleSuccessfulAuth(loginData);
    } catch (error) {
      message.error('Login failed. Please check your credentials and tenant slug.');
      throw error;
    }
  };

  const platformLogin = async (email: string, password: string) => {
    try {
      const loginData = await platformLoginApi(email, password);
      handleSuccessfulAuth(loginData);
    } catch (error) {
      message.error('Platform login failed. Please check super admin credentials.');
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        tenant,
        isAuthenticated: Boolean(token),
        isInitialized,
        isReady,
        login,
        platformLogin,
        logout,
        handleSuccessfulAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
