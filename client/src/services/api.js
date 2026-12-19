import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

/**
 * Registers a callback invoked whenever the API responds with HTTP 401.
 * AuthContext registers this on mount so expired/invalid sessions clear cleanly.
 */
export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

/**
 * Request Interceptor:
 * Attaches custom X-Requested-With header for CSRF-hardening & server identification.
 */
api.interceptors.request.use(
  (config) => {
    config.headers['X-Requested-With'] = 'XMLHttpRequest';
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor:
 * - Triggers registered 401 unauthorized handler
 * - Normalizes error messages onto error.normalizedMessage
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401 && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    const serverMessage =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message;

    error.normalizedMessage =
      status === 0 || error?.code === 'ERR_NETWORK'
        ? 'Unable to reach the server. Please check your connection.'
        : serverMessage || 'An unexpected error occurred.';

    if (Array.isArray(error?.response?.data?.errors)) {
      error.fieldErrors = error.response.data.errors;
    }

    return Promise.reject(error);
  }
);

export default api;
