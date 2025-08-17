import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Store CSRF token
let cachedCSRFToken: string | null = null;

// Get CSRF token (cached)
const getCSRFToken = async () => {
  if (!cachedCSRFToken) {
    try {
      console.log('Fetching CSRF token...');
      const response = await axios.get(`${API_BASE_URL}/csrf-token`);
      cachedCSRFToken = response.data.csrfToken;
      console.log('CSRF token received:', cachedCSRFToken);
    } catch (error) {
      console.error('Failed to get CSRF token:', error);
      return null;
    }
  }
  return cachedCSRFToken;
};

// Request interceptor - add JWT and CSRF tokens
api.interceptors.request.use(async (config) => {
  console.log('Request interceptor called for:', config.method, config.url);
  
  // Add JWT token
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Add CSRF token for POST requests
  if (['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase() || '')) {
    console.log('Getting CSRF token for', config.method, 'request');
    const csrfToken = await getCSRFToken();
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
      console.log('Added CSRF token to headers');
    } else {
      console.error('No CSRF token available');
    }
  }
  
  console.log('Final request headers:', config.headers);
  return config;
});

export const authAPI = {
  signup: async (data: { email: string; password: string; name?: string }) => {
    const csrfToken = await getCSRFToken();
    return api.post('/auth/signup', data, {
      headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {}
    });
  },
  
  signin: async (data: { email: string; password: string }) => {
    const csrfToken = await getCSRFToken();
    console.log('Making signin request with CSRF token:', csrfToken);
    return axios.post(`${API_BASE_URL}/auth/signin`, data, {
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken
      }
    });
  },
  
  logout: async () => {
    const csrfToken = await getCSRFToken();
    return api.post('/auth/logout', {}, {
      headers: csrfToken ? { 'X-CSRF-Token': csrfToken } : {}
    });
  },
};

export { getCSRFToken };

export default api;