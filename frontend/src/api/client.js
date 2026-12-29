import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'sweety_auth_token';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let onUnauthorizedCallback = null;

export const setUnauthorizedHandler = (callback) => {
  onUnauthorizedCallback = callback;
};

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthRequest =
      error.config?.url?.includes('/auth/login') ||
      error.config?.url?.includes('/auth/register');

    if (status === 401 && !isAuthRequest && typeof onUnauthorizedCallback === 'function') {
      onUnauthorizedCallback();
    }

    return Promise.reject(error);
  }
);

export const extractApiError = (error, fallback = 'Something went wrong. Please try again.') => {
  const apiError = error?.response?.data?.error;
  if (apiError?.message) {
    return {
      message: apiError.message,
      code: apiError.code || 'API_ERROR',
      details: apiError.details || null,
      status: error.response?.status,
    };
  }

  if (error?.message === 'Network Error') {
    return {
      message: 'Unable to reach the server. Please verify the backend API is running.',
      code: 'NETWORK_ERROR',
      details: null,
      status: 0,
    };
  }

  return {
    message: fallback,
    code: 'UNKNOWN_ERROR',
    details: null,
    status: error?.response?.status || 0,
  };
};

export default apiClient;
