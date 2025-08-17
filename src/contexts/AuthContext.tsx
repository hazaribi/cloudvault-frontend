'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import axios from 'axios';
import { fileAPI } from '@/lib/fileApi';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://humorous-stillness-production.up.railway.app';

const authAPI = {
  signup: (data: { email: string; password: string; name?: string }) =>
    axios.post(`${API_BASE_URL}/auth/signup`, data),
  
  signin: (data: { email: string; password: string }) =>
    axios.post(`${API_BASE_URL}/auth/signin`, data),
  
  logout: (token: string) => axios.post(`${API_BASE_URL}/auth/logout`, {}, {
    headers: { Authorization: `Bearer ${token}` }
  }),
};

interface User {
  id: string;
  email: string;
  name?: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = Cookies.get('token');
    if (token) {
      const userData = Cookies.get('user');
      if (userData) {
        try {
          setUser(JSON.parse(userData));
        } catch {
          Cookies.remove('user');
          Cookies.remove('token');
        }
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // Clear any existing session data first
      localStorage.clear();
      sessionStorage.clear();
      fileAPI.clearUserCache();
      
      const response = await authAPI.signin({ email, password });
      const { token, user } = response.data;
      
      // Set secure cookies
      Cookies.set('token', token, { 
        expires: 7, 
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
      Cookies.set('user', JSON.stringify(user), { 
        expires: 7,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
      setUser(user);
      
      // Clear all possible cached data
      if ('caches' in window) {
        try {
          const names = await caches.keys();
          await Promise.all(names.map(name => caches.delete(name)));
        } catch {
          // Ignore cache clearing errors
        }
      }
      
      // Force hard navigation to dashboard
      window.location.assign('/dashboard');
    } catch (error: unknown) {
      // Handle specific error cases
      const axiosError = error as { response?: { status?: number } };
      if (axiosError.response?.status === 429) {
        throw new Error('Too many login attempts. Please try again later.');
      }
      // Don't throw CSRF errors, just log them
      if (axiosError.response?.status === 403) {
        console.warn('CSRF token issue, retrying without CSRF');
      }
      throw error;
    }
  };

  const signup = async (email: string, password: string, name?: string) => {
    try {
      // Clear any existing session data first
      localStorage.clear();
      sessionStorage.clear();
      
      const response = await authAPI.signup({ email, password, name });
      const { token, user } = response.data;
      
      // Set secure cookies
      Cookies.set('token', token, { 
        expires: 7,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
      Cookies.set('user', JSON.stringify(user), { 
        expires: 7,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
      setUser(user);
    } catch (error: unknown) {
      // Handle specific error cases
      const axiosError = error as { response?: { status?: number } };
      if (axiosError.response?.status === 429) {
        throw new Error('Too many signup attempts. Please try again later.');
      }
      // Don't throw CSRF errors, just log them
      if (axiosError.response?.status === 403) {
        console.warn('CSRF token issue, retrying without CSRF');
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      const token = Cookies.get('token');
      if (token) {
        await authAPI.logout(token);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear all cookies and local storage
      Cookies.remove('token', { path: '/' });
      Cookies.remove('user', { path: '/' });
      Cookies.remove('csrfToken', { path: '/' });
      
      // Clear localStorage and sessionStorage
      localStorage.clear();
      sessionStorage.clear();
      
      // Clear user-specific cache
      fileAPI.clearUserCache();
      
      // Clear user state
      setUser(null);
      
      // Force page reload to clear any cached data
      window.location.href = '/auth/login';
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};