import axios from 'axios';
import Cookies from 'js-cookie';
import { apiCache } from './cache';

// Get current user ID for cache isolation
const getCurrentUserId = () => {
  try {
    const userCookie = Cookies.get('user');
    if (userCookie) {
      const user = JSON.parse(userCookie);
      return user.id;
    }
  } catch {
    // Ignore parsing errors
  }
  return 'anonymous';
};

// User-specific cache wrapper
const userCache = {
  get: (key: string) => {
    const userKey = `${getCurrentUserId()}_${key}`;
    return apiCache.get(userKey);
  },
  set: (key: string, data: unknown, ttl?: number) => {
    const userKey = `${getCurrentUserId()}_${key}`;
    apiCache.set(userKey, data, ttl);
  },
  invalidate: (pattern: string) => {
    const userId = getCurrentUserId();
    apiCache.invalidate(`${userId}_${pattern}`);
  },
  clearUser: () => {
    const userId = getCurrentUserId();
    apiCache.invalidate(userId);
  }
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://humorous-stillness-production.up.railway.app';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Add JWT token to requests
api.interceptors.request.use((config) => {
  const token = Cookies.get('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor for error handling with retry logic
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Handle rate limiting with retry
    if (error.response?.status === 429 && !originalRequest._retry) {
      originalRequest._retry = true;
      const retryAfter = error.response.headers['retry-after'] || 2;
      console.log(`Rate limited. Retrying after ${retryAfter} seconds...`);
      await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
      return api(originalRequest);
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.warn(`API ${error.response?.status || 'Network'} Error:`, error.config?.url?.split('/').pop());
    }
    return Promise.reject(error);
  }
);

export const fileAPI = {
  // Clear user-specific cache (call on logout/login)
  clearUserCache: () => {
    userCache.clearUser();
  },
  // Health check
  healthCheck: () => api.get('/health'),
  getFiles: async (folderId?: string) => {
    // Skip API call for special folders that don't exist on backend
    if (folderId === 'starred' || folderId === 'recent' || folderId === 'shared') {
      return { data: { data: [] } };
    }
    
    const cacheKey = `files_${folderId || 'root'}`;
    const cached = userCache.get(cacheKey);
    if (cached) return { data: cached };
    
    try {
      const params = new URLSearchParams();
      if (folderId) params.append('folderId', folderId);
      const response = await api.get(`/api/files?${params.toString()}`);
      userCache.set(cacheKey, response.data);
      return response;
    } catch (error) {
      // Return empty data on network/CORS errors to prevent app crash
      return { data: { data: [] } };
    }
  },
  
  getFolders: async (parentId?: string) => {
    // Skip API call for special folders that don't exist on backend
    if (parentId === 'starred' || parentId === 'recent' || parentId === 'shared') {
      return { data: { data: [] } };
    }
    
    const cacheKey = `folders_${parentId || 'root'}`;
    const cached = userCache.get(cacheKey);
    if (cached) return { data: cached };
    
    try {
      const params = new URLSearchParams();
      if (parentId) params.append('parentId', parentId);
      const response = await api.get(`/api/folders?${params.toString()}`);
      userCache.set(cacheKey, response.data);
      return response;
    } catch (error) {
      // Return empty data on network/CORS errors to prevent app crash
      return { data: { data: [] } };
    }
  },
  
  createFolder: async (name: string, parentId?: string) => {
    const data: { name: string; parentId?: string } = { name };
    if (parentId) data.parentId = parentId;
    const response = await api.post('/api/folders', data);
    userCache.invalidate(`folders_${parentId || 'root'}`);
    return response;
  },
  
  uploadFile: async (file: File, folderId?: string) => {
    // Validate file size (5MB limit)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return Promise.reject(new Error('File size exceeds 5MB limit'));
    }

    const formData = new FormData();
    formData.append('file', file);
    if (folderId) formData.append('folderId', folderId);
    
    try {
      const response = await api.post('/api/files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      // Invalidate cache after successful upload
      userCache.invalidate(`files_${folderId || 'root'}`);
      return response;
    } catch (error: unknown) {
      const axiosError = error as { response?: { status?: number }; message?: string };
      console.warn('Upload failed:', axiosError.message);
      
      // Show user-friendly error for backend issues
      if (axiosError.response?.status === 500) {
        throw new Error('Upload service temporarily unavailable. Please try again later.');
      }
      
      throw error;
    }
  },
  
  deleteFile: async (id: string) => {
    try {
      const response = await api.delete(`/api/files/${id}`);
      userCache.invalidate('files_');
      userCache.invalidate('trash_');
      return response;
    } catch (error) {
      throw error;
    }
  },
  
  deleteFolder: async (id: string) => {
    try {
      const response = await api.delete(`/api/folders/${id}`);
      userCache.invalidate('folders_');
      userCache.invalidate('trash_');
      return response;
    } catch (error) {
      throw error;
    }
  },
  
  renameFile: async (id: string, name: string) => {
    const response = await api.put(`/api/files/${id}`, { name });
    userCache.invalidate('files_');
    apiCache.invalidate(); // Clear all cache to ensure UI updates
    return response;
  },
  
  renameFolder: async (id: string, name: string) => {
    const response = await api.put(`/api/folders/${id}`, { name });
    userCache.invalidate('folders_');
    apiCache.invalidate(); // Clear all cache to ensure UI updates
    return response;
  },

  // New methods for enhanced functionality
  getFileDownloadUrl: (id: string) => 
    api.get(`/api/files/${id}/download`),

  shareFile: (id: string) => 
    api.post(`/api/files/${id}/share`, {}),

  shareWithUser: (fileId: string, email: string, permission: 'view' | 'edit') => 
    api.post(`/api/files/${fileId}/permissions`, { email, permission }),

  unshareFile: (id: string) => 
    api.delete(`/api/files/${id}/share`),

  updateSharePermission: (id: string, permission: 'viewer' | 'editor') => 
    api.put(`/api/files/${id}/share`, { permission }),

  getSharedFile: (token: string) => 
    api.get(`/api/files/shared/${token}`),

  getPublicFile: (token: string) => 
    api.get(`/api/files/public/${token}`),

  searchFiles: (query: string, type?: 'files' | 'folders' | 'all') => {
    const params = new URLSearchParams({ q: query });
    if (type) params.append('type', type);
    return api.get(`/api/search?${params.toString()}`);
  },

  // Trash operations
  getTrashFiles: async () => {
    const cached = apiCache.get('trash_files');
    if (cached) return { data: cached };
    try {
      const response = await api.get('/api/files/trash');
      apiCache.set('trash_files', response.data, 2 * 60 * 1000); // 2 min cache
      return response;
    } catch (error) {
      return { data: { data: [] } };
    }
  },
  
  getTrashFolders: async () => {
    const cached = apiCache.get('trash_folders');
    if (cached) return { data: cached };
    try {
      const response = await api.get('/api/folders/trash');
      apiCache.set('trash_folders', response.data, 2 * 60 * 1000);
      return response;
    } catch (error) {
      return { data: { data: [] } };
    }
  },

  restoreFile: async (id: string) => {
    const response = await api.post(`/api/files/${id}/restore`);
    userCache.invalidate('trash_');
    userCache.invalidate('files_');
    return response;
  },

  restoreFolder: async (id: string) => {
    const response = await api.post(`/api/folders/${id}/restore`);
    userCache.invalidate('trash_');
    userCache.invalidate('folders_');
    return response;
  },

  permanentDeleteFile: async (id: string) => {
    const response = await api.delete(`/api/files/${id}/permanent`);
    apiCache.invalidate('trash_files');
    return response;
  },

  permanentDeleteFolder: async (id: string) => {
    const response = await api.delete(`/api/folders/${id}/permanent`);
    apiCache.invalidate('trash_folders');
    return response;
  },

  // File versioning
  getFileVersions: async (fileId: string) => {
    const cached = apiCache.get(`versions_${fileId}`);
    if (cached) return { data: cached };
    const response = await api.get(`/api/files/${fileId}/versions`);
    apiCache.set(`versions_${fileId}`, response.data, 60 * 1000); // 1 min cache
    return response;
  },

  restoreFileVersion: async (fileId: string, versionId: string) => {
    const response = await api.post(`/api/files/${fileId}/versions/${versionId}/restore`);
    apiCache.invalidate(`versions_${fileId}`);
    apiCache.invalidate('files_');
    return response;
  },

  deleteFileVersion: async (fileId: string, versionId: string) => {
    const response = await api.delete(`/api/files/${fileId}/versions/${versionId}`);
    apiCache.invalidate(`versions_${fileId}`);
    return response;
  },
};