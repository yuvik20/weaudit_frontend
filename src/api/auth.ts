import api from './axios';

export interface TenantInfo {
  id: number;
  slug: string;
  companyName: string;
}

export interface AuthResponse {
  token: string;
  refreshToken?: string | null;
  refreshTokenExpiresAt?: string | null;
  name: string;
  email: string;
  id: number;
  role: string[];
  tenant?: TenantInfo | null;
  scope?: 'tenant' | 'platform';
}

export const loginApi = async (
  email: string,
  password: string,
  companySlug?: string
): Promise<AuthResponse> => {
  const payload: Record<string, string> = { email, password };
  if (companySlug) payload.companySlug = companySlug;
  const res = await api.post('/auth/login', payload);
  return res.data.data;
};

export const platformLoginApi = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  const res = await api.post('/auth/platform-login', { email, password });
  return res.data.data;
};

export const signupUser = async (
  name: string,
  email: string,
  password: string,
  companyName: string,
  gstNumber: string,
  companySlug?: string
): Promise<AuthResponse> => {
  const payload: Record<string, string> = { name, email, password, companyName, gstNumber };
  if (companySlug) payload.companySlug = companySlug;
  const res = await api.post('/auth/signup', payload);
  return res.data.data;
};

export const refreshTokenApi = async (refreshToken: string): Promise<AuthResponse> => {
  const res = await api.post('/auth/refresh', { refreshToken });
  return res.data.data;
};

export const logoutApi = async (refreshToken: string): Promise<void> => {
  await api.post('/auth/logout', { refreshToken });
};