import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  signup: (data: { email: string; password: string; name?: string }) =>
    api.post('/auth/signup', data),
  
  signin: (data: { email: string; password: string }) =>
    api.post('/auth/signin', data),
  
  logout: () => api.post('/auth/logout'),
};

export default api;