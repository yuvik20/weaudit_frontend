import axios from 'axios';

type RequestMetadata = {
  startTime: number;
  requestId: string;
};

type RequestConfigWithMetadata = {
  metadata?: RequestMetadata;
  _retry?: boolean;
  headers: Record<string, string>;
  method?: string;
  url?: string;
};

type RefreshResponse = {
  success: boolean;
  data?: {
    token: string;
    refreshToken: string;
    refreshTokenExpiresAt: string;
  };
};

const baseURL = import.meta.env.VITE_API_BASE_URL;
const apiLoggingEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_API_LOGS === 'true';

const api = axios.create({
  baseURL,
});

api.interceptors.request.use(
  (config) => {
    const configWithMetadata = config as typeof config & RequestConfigWithMetadata;
    configWithMetadata.headers = configWithMetadata.headers ?? {};
    configWithMetadata.metadata = {
      startTime: performance.now(),
      requestId:
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    };

    const token = localStorage.getItem('authToken');
    if (token) {
      configWithMetadata.headers.Authorization = `Bearer ${token}`;
      configWithMetadata.headers['x-auth-token'] = token;
    }
    configWithMetadata.headers['Cache-Control'] = 'no-cache';
    configWithMetadata.headers.Pragma = 'no-cache';
    configWithMetadata.headers['x-request-id'] = configWithMetadata.metadata.requestId;

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    const configWithMetadata = response.config as typeof response.config & RequestConfigWithMetadata;
    const durationMs = configWithMetadata.metadata
      ? Math.round(performance.now() - configWithMetadata.metadata.startTime)
      : 0;

    if (apiLoggingEnabled) {
      console.info('[api]', {
        requestId: configWithMetadata.metadata?.requestId,
        method: configWithMetadata.method?.toUpperCase(),
        url: configWithMetadata.url,
        status: response.status,
        durationMs,
      });
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config as RequestConfigWithMetadata | undefined;
    const durationMs = originalRequest?.metadata
      ? Math.round(performance.now() - originalRequest.metadata.startTime)
      : 0;

    if (apiLoggingEnabled) {
      console.warn('[api]', {
        requestId: originalRequest?.metadata?.requestId,
        method: originalRequest?.method?.toUpperCase(),
        url: originalRequest?.url,
        status: error?.response?.status,
        durationMs,
        message: error?.message,
      });
    }

    if (error?.response?.status === 401 && originalRequest && !originalRequest._retry) {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        localStorage.removeItem('authToken');
        return Promise.reject(error);
      }

      try {
        originalRequest._retry = true;

        const refreshResponse = await axios.post<RefreshResponse>(
          `${baseURL}/auth/refresh`,
          { refreshToken }
        );

        if (refreshResponse.data?.success && refreshResponse.data?.data?.token) {
          const { token, refreshToken: newRefresh, refreshTokenExpiresAt } = refreshResponse.data.data;
          localStorage.setItem('authToken', token);
          localStorage.setItem('refreshToken', newRefresh);
          localStorage.setItem('refreshTokenExpiresAt', refreshTokenExpiresAt);

          originalRequest.headers.Authorization = `Bearer ${token}`;
          originalRequest.headers['x-auth-token'] = token;
          return api(originalRequest);
        }
      } catch (refreshError) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('refreshTokenExpiresAt');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

