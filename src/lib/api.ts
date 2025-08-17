import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://humorous-stillness-production.up.railway.app';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Enable cookies for CSRF
  timeout: 10000, // 10 second timeout
});

// CSRF token management
let csrfToken: string | null = null;

const getCSRFToken = async (): Promise<string | null> => {
  if (!csrfToken) {
    try {
      // Use a simple GET request without credentials first
      const response = await axios.get(`${API_BASE_URL}/csrf-token`);
      csrfToken = response.data.csrfToken;
      if (csrfToken) {
        Cookies.set('csrfToken', csrfToken, { expires: 1 }); // 1 day
      }
    } catch (error) {
      console.error('Failed to get CSRF token:', error);
      throw error;
    }
  }
  return csrfToken;
};

// Request interceptor
api.interceptors.request.use(async (config) => {
  try {
    // Add JWT token
    const token = Cookies.get('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Add CSRF token for state-changing requests
    if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase() || '')) {
      try {
        const csrf = await getCSRFToken();
        if (csrf) {
          config.headers['X-CSRF-Token'] = csrf;
        }
      } catch (error) {
        console.warn('Failed to add CSRF token, continuing without it:', error);
        // Continue without CSRF token for now
      }
    }

    return config;
  } catch (error) {
    console.error('Request interceptor error:', error);
    return config;
  }
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 403 && error.response?.data?.error?.includes('CSRF')) {
      // CSRF token expired, clear it and retry
      csrfToken = null;
      Cookies.remove('csrfToken');
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  signup: (data: { email: string; password: string; name?: string }) =>
    api.post('/auth/signup', data),
  
  signin: (data: { email: string; password: string }) =>
    api.post('/auth/signin', data),
  
  logout: () => api.post('/auth/logout'),
};

export { getCSRFToken };
export default api;