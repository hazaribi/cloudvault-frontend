'use client';

import { useState, useEffect, lazy, Suspense, useMemo, useCallback } from 'react';
import { fileAPI } from '@/lib/fileApi';
import { useAuth } from '@/contexts/AuthContext';
import Breadcrumb from './Breadcrumb';
import FileItem from './FileItem';
import Toast from './Toast';
import VirtualGrid from './VirtualGrid';

const FilePreview = lazy(() => import('./FilePreview'));
const ShareModal = lazy(() => import('./ShareModal'));
const VersionHistory = lazy(() => import('./VersionHistory'));

interface FileExplorerProps {
  currentFolderId: string | null;
  onFolderChange: (folderId: string | null) => void;
}

export default function FileExplorer({ currentFolderId, onFolderChange }: FileExplorerProps) {
  const { user } = useAuth();
  const [files, setFiles] = useState<Array<{ id: string; name: string; [key: string]: unknown }>>([]);
  const [folders, setFolders] = useState<Array<{ id: string; name: string; [key: string]: unknown }>>([]);
  const [loading, setLoading] = useState(true);
  const [breadcrumbPath, setBreadcrumbPath] = useState<Array<{ id: string | null; name: string }>>([{ id: null, name: 'My Drive' }]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [previewFile, setPreviewFile] = useState<{ id: string; name: string; [key: string]: unknown } | null>(null);
  const [shareFile, setShareFile] = useState<{ id: string; name: string; [key: string]: unknown } | null>(null);
  const [versionFile, setVersionFile] = useState<{ id: string; name: string; [key: string]: unknown } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [filteredFiles, setFilteredFiles] = useState<Array<{ id: string; name: string; [key: string]: unknown }>>([]);
  const [filteredFolders, setFilteredFolders] = useState<Array<{ id: string; name: string; [key: string]: unknown }>>([]);
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    console.log('useEffect triggered - currentFolderId changed to:', currentFolderId);
    loadContent();
  }, [currentFolderId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for custom events from NewButton
  useEffect(() => {
    const handleFileUpload = (event: CustomEvent) => {
      uploadFiles(event.detail);
    };
    
    const handleFolderUpload = (event: CustomEvent) => {
      uploadFiles(event.detail, true);
    };
    
    const handleNewFolder = () => {
      handleCreateFolder();
    };

    window.addEventListener('fileUpload', handleFileUpload as EventListener);
    window.addEventListener('folderUpload', handleFolderUpload as EventListener);
    window.addEventListener('newFolder', handleNewFolder);

    return () => {
      window.removeEventListener('fileUpload', handleFileUpload as EventListener);
      window.removeEventListener('folderUpload', handleFolderUpload as EventListener);
      window.removeEventListener('newFolder', handleNewFolder);
    };
  }, [currentFolderId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Force reload when user changes (for proper session isolation)
  useEffect(() => {
    if (user) {
      // Clear any cached data and reload for new user
      fileAPI.clearUserCache();
      loadContent();
    } else {
      // Clear data when user logs out
      setFiles([]);
      setFolders([]);
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const sortItems = useCallback((items: Array<{ id: string; name: string; [key: string]: unknown }>) => {
    return [...items].sort((a, b) => {
      let aValue: string | number | Date;
      let bValue: string | number | Date;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'size':
          aValue = (a.size as number) || 0;
          bValue = (b.size as number) || 0;
          break;
        case 'date':
          aValue = new Date((a.updatedAt as string) || (a.createdAt as string) || 0);
          bValue = new Date((b.updatedAt as string) || (b.createdAt as string) || 0);
          break;
        default:
          return 0;
      }
      
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [sortBy, sortOrder]);

  const { filteredF, filteredFo } = useMemo(() => {
    let filteredF = files;
    let filteredFo = folders;
    
    if (debouncedSearchQuery.trim()) {
      const query = debouncedSearchQuery.toLowerCase();
      filteredF = files.filter(file => file.name.toLowerCase().includes(query));
      filteredFo = folders.filter(folder => folder.name.toLowerCase().includes(query));
    }
    
    return {
      filteredF: sortItems(filteredF),
      filteredFo: sortItems(filteredFo)
    };
  }, [debouncedSearchQuery, files, folders, sortItems]);

  useEffect(() => {
    setFilteredFiles(filteredF);
    setFilteredFolders(filteredFo);
  }, [filteredF, filteredFo]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement;
        searchInput?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const loadContent = async () => {
    setLoading(true);
    console.log('Loading content for folder:', currentFolderId);
    try {
      if (currentFolderId === 'trash') {
        // Load trash items
        const [filesRes, foldersRes] = await Promise.all([
          fileAPI.getTrashFiles(),
          fileAPI.getTrashFolders()
        ]);
        
        setFiles(filesRes.data?.data || filesRes.data || []);
        setFolders(foldersRes.data?.data || foldersRes.data || []);
      } else if (currentFolderId === 'recent') {
        // Load recent files (last 30 days)
        const filesRes = await fileAPI.getFiles();
        const allFiles = filesRes.data?.data || filesRes.data || [];
        const recentFiles = allFiles.filter((file: { created_at?: string; updated_at?: string }) => {
          const fileDate = new Date(file.created_at || file.updated_at || '');
          const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          return fileDate > thirtyDaysAgo;
        }).sort((a: { created_at?: string; updated_at?: string }, b: { created_at?: string; updated_at?: string }) => new Date(b.updated_at || b.created_at || '').getTime() - new Date(a.updated_at || a.created_at || '').getTime());
        
        setFiles(recentFiles.slice(0, 50)); // Show last 50 recent files
        setFolders([]);
      } else if (currentFolderId === 'starred' || currentFolderId === 'shared') {
        // Special folders - return empty for now
        setFiles([]);
        setFolders([]);
      } else {
        // Load regular content (My Drive and actual folders)
        console.log('Loading files and folders for:', currentFolderId);
        const [filesRes, foldersRes] = await Promise.all([
          fileAPI.getFiles(currentFolderId || undefined),
          fileAPI.getFolders(currentFolderId || undefined)
        ]);
        
        console.log('Files response:', filesRes);
        console.log('Folders response:', foldersRes);
        
        const filesData = filesRes.data?.data || filesRes.data?.files || filesRes.data || [];
        const foldersData = foldersRes.data?.data || foldersRes.data?.folders || foldersRes.data || [];
        
        console.log('Processed files:', filesData);
        console.log('Processed folders:', foldersData);
        
        setFiles(Array.isArray(filesData) ? filesData : []);
        setFolders(Array.isArray(foldersData) ? foldersData : []);
      }
    } catch (error) {
      console.warn('Load content failed:', (currentFolderId || 'root').replace(/[\r\n]/g, ' '));
      setFiles([]);
      setFolders([]);
      setToast({ message: 'Failed to load files', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleFolderDoubleClick = (folder: { id: string; name: string }) => {
    console.log('Navigating to folder:', folder.name, 'ID:', folder.id);
    console.log('Current folder ID before change:', currentFolderId);
    // Clear cache but don't clear state immediately
    fileAPI.clearUserCache();
    setBreadcrumbPath(prev => {
      console.log('Breadcrumb path before:', prev);
      const newPath = [...prev, { id: folder.id, name: folder.name }];
      console.log('Breadcrumb path after:', newPath);
      return newPath;
    });
    // Update URL hash to persist folder
    window.location.hash = folder.id;
    console.log('Calling onFolderChange with:', folder.id);
    onFolderChange(folder.id);
  };

  const handleBreadcrumbNavigate = (folderId: string | null) => {
    console.log('Breadcrumb navigation to:', folderId);
    const targetIndex = breadcrumbPath.findIndex(item => item.id === folderId);
    if (targetIndex !== -1) {
      const newPath = breadcrumbPath.slice(0, targetIndex + 1);
      console.log('Breadcrumb path updated:', newPath);
      // Clear cache to force fresh load
      fileAPI.clearUserCache();
      setBreadcrumbPath(newPath);
      onFolderChange(folderId);
    }
  };

  const handleCreateFolder = async () => {
    const name = prompt('Enter folder name:');
    if (name?.trim()) {
      try {
        const response = await fileAPI.createFolder(name.trim(), currentFolderId || undefined);
        console.log('Folder created:', response.data);
        loadContent();
      } catch (error: unknown) {
        console.error('Create folder error:', error);
        const axiosError = error as { response?: { data?: { error?: string } } };
        alert(axiosError.response?.data?.error || 'Failed to create folder');
      }
    }
  };

  const uploadFiles = async (fileList: FileList, isFolder = false) => {
    let successCount = 0;
    const folderMap = new Map<string, string>(); // path -> folderId

    if (isFolder) {
      // Extract unique folder paths
      const folderPaths = new Set<string>();
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const relativePath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
        const pathParts = relativePath.split('/');
        
        // Build nested folder structure
        for (let j = 1; j < pathParts.length; j++) {
          const folderPath = pathParts.slice(0, j).join('/');
          folderPaths.add(folderPath);
        }
      }

      // Create folders in order (parent first)
      const sortedPaths = Array.from(folderPaths).sort();
      for (const folderPath of sortedPaths) {
        const pathParts = folderPath.split('/');
        const folderName = pathParts[pathParts.length - 1];
        const parentPath = pathParts.slice(0, -1).join('/');
        const parentFolderId = parentPath ? folderMap.get(parentPath) : currentFolderId;
        
        try {
          const response = await fileAPI.createFolder(folderName, parentFolderId || undefined);
          folderMap.set(folderPath, response.data.folder?.id || response.data.id);
        } catch (createError) {
          console.error(`Failed to create folder ${folderName}:`, createError);
        }
      }
    }

    // Upload files
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const fileKey = `${file.name}-${Date.now()}`;
      
      try {
        setUploadProgress(prev => ({ ...prev, [fileKey]: 0 }));
        
        let targetFolderId = currentFolderId;
        
        if (isFolder) {
          const relativePath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
          const pathParts = relativePath.split('/');
          if (pathParts.length > 1) {
            const folderPath = pathParts.slice(0, -1).join('/');
            targetFolderId = folderMap.get(folderPath) || currentFolderId;
          }
        }
        
        await fileAPI.uploadFile(file, targetFolderId || undefined);
        
        setUploadProgress(prev => ({ ...prev, [fileKey]: 100 }));
        successCount++;
        
        setTimeout(() => {
          setUploadProgress(prev => {
            const newProgress = { ...prev };
            delete newProgress[fileKey];
            return newProgress;
          });
        }, 1000);
        
      } catch (error: unknown) {
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[fileKey];
          return newProgress;
        });
        const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
        const errorMsg = axiosError.response?.data?.message || axiosError.message || 'Upload failed';
        setToast({ message: `Failed to upload ${file.name}: ${errorMsg}`, type: 'error' });
      }
    }

    if (successCount > 0) {
      setToast({ 
        message: `Successfully uploaded ${successCount} file${successCount > 1 ? 's' : ''}`, 
        type: 'success' 
      });
    }
    
    loadContent();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files) {
      await uploadFiles(files);
      event.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      await uploadFiles(files);
    }
  };

  const handleRename = async (id: string, name: string, type: 'file' | 'folder') => {
    try {
      if (type === 'file') {
        await fileAPI.renameFile(id, name);
      } else {
        await fileAPI.renameFolder(id, name);
      }
      console.log(`${type} renamed successfully`);
      loadContent();
    } catch (error: unknown) {
      console.error('Rename error:', error);
      const axiosError = error as { response?: { data?: { error?: string } } };
      alert(axiosError.response?.data?.error || `Failed to rename ${type}`);
    }
  };

  const handleItemSelect = (id: string, isSelected: boolean) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (isSelected) {
        newSet.add(id);
      } else {
        newSet.delete(id);
      }
      return newSet;
    });
  };

  const handleBulkDelete = async () => {
    if (selectedItems.size === 0) return;
    
    const action = currentFolderId === 'trash' ? 'permanently delete' : 'move to trash';
    if (!confirm(`Are you sure you want to ${action} ${selectedItems.size} selected items?`)) return;
    
    try {
      const deletePromises = Array.from(selectedItems).map(async (id) => {
        const isFile = files.some(f => f.id === id);
        const isFolder = folders.some(f => f.id === id);
        
        if (currentFolderId === 'trash') {
          return isFile ? fileAPI.permanentDeleteFile(id) : fileAPI.permanentDeleteFolder(id);
        } else {
          return isFile ? fileAPI.deleteFile(id) : fileAPI.deleteFolder(id);
        }
      });
      
      await Promise.all(deletePromises);
      
      fileAPI.clearUserCache();
      setSelectedItems(new Set());
      setSelectionMode(false);
      setToast({ message: `${selectedItems.size} items ${currentFolderId === 'trash' ? 'permanently deleted' : 'moved to trash'}`, type: 'success' });
      loadContent();
    } catch (error) {
      setToast({ message: 'Failed to delete some items', type: 'error' });
    }
  };

  const handleDelete = async (id: string, type: 'file' | 'folder') => {
    if (!confirm(`Are you sure you want to ${currentFolderId === 'trash' ? 'permanently delete' : 'move to trash'} this ${type}?`)) return;
    
    try {
      if (currentFolderId === 'trash') {
        // Permanent delete from trash
        if (type === 'file') {
          await fileAPI.permanentDeleteFile(id);
        } else {
          await fileAPI.permanentDeleteFolder(id);
        }
      } else {
        // Move to trash
        if (type === 'file') {
          await fileAPI.deleteFile(id);
        } else {
          await fileAPI.deleteFolder(id);
        }
      }
      
      // Clear all cache to ensure trash updates
      fileAPI.clearUserCache();
      // Force clear API cache as well
      if (typeof window !== 'undefined') {
        // Clear all cached API responses
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
          if (key.includes('cache') || key.includes('trash') || key.includes('files') || key.includes('folders')) {
            localStorage.removeItem(key);
          }
        });
      }
      setFiles([]);
      setFolders([]);
      setToast({ message: `${type} ${currentFolderId === 'trash' ? 'permanently deleted' : 'moved to trash'}`, type: 'success' });
      setTimeout(() => loadContent(), 100);
    } catch (error: unknown) {
      console.error('Delete error:', error);
      const axiosError = error as { response?: { data?: { error?: string } } };
      setToast({ message: axiosError.response?.data?.error || `Failed to delete ${type}`, type: 'error' });
    }
  };

  const handleRestore = async (id: string, type: 'file' | 'folder') => {
    try {
      if (type === 'file') {
        await fileAPI.restoreFile(id);
      } else {
        await fileAPI.restoreFolder(id);
      }
      setToast({ message: `${type} restored successfully`, type: 'success' });
      loadContent();
    } catch (error: unknown) {
      console.error('Restore error:', error);
      const axiosError = error as { response?: { data?: { error?: string } } };
      setToast({ message: axiosError.response?.data?.error || `Failed to restore ${type}`, type: 'error' });
    }
  };

  const handlePermanentDelete = async (id: string, type: 'file' | 'folder') => {
    try {
      if (type === 'file') {
        await fileAPI.permanentDeleteFile(id);
      } else {
        await fileAPI.permanentDeleteFolder(id);
      }
      setToast({ message: `${type} permanently deleted`, type: 'success' });
      loadContent();
    } catch (error: unknown) {
      console.error('Permanent delete error:', error);
      const axiosError = error as { response?: { data?: { error?: string } } };
      setToast({ message: axiosError.response?.data?.error || `Failed to permanently delete ${type}`, type: 'error' });
    }
  };



  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <Breadcrumb path={breadcrumbPath} onNavigate={handleBreadcrumbNavigate} />
          
          <div className="flex items-center space-x-3">
            {/* Multi-select toggle */}
            <button
              onClick={() => {
                setSelectionMode(!selectionMode);
                setSelectedItems(new Set());
              }}
              className={`px-3 py-2 text-sm rounded-lg border ${
                selectionMode ? 'bg-blue-100 border-blue-500 text-blue-700' : 'border-gray-300 hover:bg-gray-50'
              }`}
            >
              Select
            </button>
            
            {/* Bulk actions */}
            {selectionMode && selectedItems.size > 0 && (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">{selectedItems.size} selected</span>
                <button
                  onClick={handleBulkDelete}
                  className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200"
                >
                  Delete
                </button>
                <button
                  onClick={() => {
                    setSelectedItems(new Set());
                    setSelectionMode(false);
                  }}
                  className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded hover:bg-gray-200"
                >
                  Cancel
                </button>
              </div>
            )}
            
            {/* View Toggle */}
            <div className="flex border border-gray-300 rounded-lg">
              <button 
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 text-sm rounded-l-lg ${
                  viewMode === 'grid' ? 'bg-gray-100' : 'hover:bg-gray-50'
                }`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`px-3 py-1 text-sm rounded-r-lg ${
                  viewMode === 'list' ? 'bg-gray-100' : 'hover:bg-gray-50'
                }`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            

            <label className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 cursor-pointer text-sm font-medium">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <span>Upload</span>
              <input
                type="file"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
        
        <div className="flex space-x-4">
          {/* Search Bar */}
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search files and folders... (Ctrl+K)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchQuery('');
                  e.currentTarget.blur();
                }
              }}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            )}
          </div>
          
          {/* Sort Controls */}
          <div className="flex items-center space-x-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'size' | 'date')}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="name">Name</option>
              <option value="size">Size</option>
              <option value="date">Date</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              title={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
            >
              <svg className={`w-4 h-4 transition-transform ${sortOrder === 'desc' ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div 
        className={`flex-1 bg-white relative ${isDragOver ? 'bg-blue-50' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {isDragOver && (
          <div className="absolute inset-0 bg-blue-100 bg-opacity-75 flex items-center justify-center z-10 border-2 border-dashed border-blue-400">
            <div className="text-center">
              <svg className="w-16 h-16 text-blue-500 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <p className="text-xl font-semibold text-blue-700">Drop files here to upload</p>
              <p className="text-blue-600">Release to upload to {currentFolderId === 'trash' ? 'Trash' : currentFolderId ? 'this folder' : 'My Drive'}</p>
            </div>
          </div>
        )}
        
        {/* Upload Progress */}
        {Object.keys(uploadProgress).length > 0 && (
          <div className="absolute top-4 left-4 right-4 z-20">
            {Object.entries(uploadProgress).map(([fileKey, progress]) => {
              const fileName = fileKey.split('-')[0];
              return (
                <div key={fileKey} className="bg-white rounded-lg shadow-lg p-3 mb-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700 truncate">{fileName}</span>
                    <span className="text-sm text-gray-500">{progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300" 
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="flex items-center space-x-2 text-gray-500">
              <div className="w-5 h-5 border-2 border-gray-300 border-t-purple-500 rounded-full animate-spin"></div>
              <span>Loading your files...</span>
            </div>
          </div>
        ) : filteredFolders.length === 0 && filteredFiles.length === 0 && !searchQuery ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <svg className="w-24 h-24 mb-4 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
            </svg>
            <h3 className="text-lg font-medium mb-2">Welcome to CloudVault</h3>
            <p className="text-sm mb-4">Upload files or create folders to get started.</p>
            <div className="flex space-x-3">
              <button
                onClick={handleCreateFolder}
                className="bg-white border border-gray-300 px-4 py-2 rounded-lg hover:bg-gray-50 text-sm font-medium"
              >
                Create folder
              </button>
              <label className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 cursor-pointer text-sm font-medium">
                Upload files
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                  multiple
                />
              </label>
            </div>
          </div>
        ) : filteredFolders.length === 0 && filteredFiles.length === 0 && searchQuery ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <svg className="w-16 h-16 mb-4 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
            </svg>
            <h3 className="text-lg font-medium mb-2">No results found</h3>
            <p className="text-sm">No files or folders match &quot;{searchQuery}&quot;</p>
          </div>
        ) : (
          <div className="p-6">
            {/* Summary */}
            <div className="mb-4 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                {searchQuery ? (
                  `Found ${filteredFolders.length + filteredFiles.length} items matching "${searchQuery}"`
                ) : (
                  `${currentFolderId === 'trash' ? 'Trash: ' : ''}${folders.length + files.length} items (${folders.length} folders, ${files.length} files)`
                )}
              </div>
              <div className="flex items-center space-x-4">
                {currentFolderId === 'trash' && (folders.length > 0 || files.length > 0) && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={async () => {
                        if (!confirm('Restore all items from trash?')) return;
                        try {
                          await Promise.all([
                            ...folders.map(folder => fileAPI.restoreFolder(folder.id)),
                            ...files.map(file => fileAPI.restoreFile(file.id))
                          ]);
                          setToast({ message: 'All items restored successfully', type: 'success' });
                          loadContent();
                        } catch {
                          setToast({ message: 'Failed to restore some items', type: 'error' });
                        }
                      }}
                      className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded hover:bg-green-200"
                    >
                      Restore All
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm('Permanently delete all items? This cannot be undone.')) return;
                        try {
                          await Promise.all([
                            ...folders.map(folder => fileAPI.permanentDeleteFolder(folder.id)),
                            ...files.map(file => fileAPI.permanentDeleteFile(file.id))
                          ]);
                          setToast({ message: 'All items permanently deleted', type: 'success' });
                          loadContent();
                        } catch {
                          setToast({ message: 'Failed to delete some items', type: 'error' });
                        }
                      }}
                      className="px-3 py-1 bg-red-100 text-red-700 text-xs rounded hover:bg-red-200"
                    >
                      Empty Trash
                    </button>
                  </div>
                )}
                <div className="text-xs text-gray-500 flex items-center space-x-1">
                  <span>Sorted by {sortBy}</span>
                  <svg className={`w-3 h-3 transition-transform ${sortOrder === 'desc' ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
              </div>
            </div>
            
            {/* File Grid */}
            {filteredFolders.length + filteredFiles.length > 50 ? (
              <VirtualGrid
                items={[...filteredFolders, ...filteredFiles]}
                renderItem={(item, index) => {
                  const isFolder = index < filteredFolders.length;
                  const actualItem = isFolder ? filteredFolders[index] : filteredFiles[index - filteredFolders.length];
                  
                  return (
                    <div className="p-2">
                      <FileItem
                        item={actualItem}
                        type={isFolder ? 'folder' : 'file'}
                        onDoubleClick={() => isFolder ? handleFolderDoubleClick(actualItem) : setPreviewFile(actualItem)}
                        onRename={(name) => handleRename(actualItem.id, name, isFolder ? 'folder' : 'file')}
                        onDelete={() => handleDelete(actualItem.id, isFolder ? 'folder' : 'file')}
                        onPreview={!isFolder ? () => setPreviewFile(actualItem) : undefined}
                        onShare={!isFolder && currentFolderId !== 'trash' ? () => setShareFile(actualItem) : undefined}
                        isTrash={currentFolderId === 'trash'}
                        onRestore={currentFolderId === 'trash' ? () => handleRestore(actualItem.id, isFolder ? 'folder' : 'file') : undefined}
                        onPermanentDelete={currentFolderId === 'trash' ? () => handlePermanentDelete(actualItem.id, isFolder ? 'folder' : 'file') : undefined}
                        onVersionHistory={!isFolder && currentFolderId !== 'trash' ? () => setVersionFile(actualItem) : undefined}
                      />
                    </div>
                  );
                }}
                itemHeight={120}
                containerHeight={400}
                itemsPerRow={6}
              />
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                {filteredFolders.map((folder: { id: string; name: string }, index: number) => (
                  <FileItem
                    key={`folder-${folder.id || index}`}
                    item={folder}
                    type="folder"
                    onDoubleClick={() => !selectionMode && handleFolderDoubleClick(folder)}
                    onRename={(name) => handleRename(folder.id, name, 'folder')}
                    onDelete={() => handleDelete(folder.id, 'folder')}
                    isTrash={currentFolderId === 'trash'}
                    onRestore={currentFolderId === 'trash' ? () => handleRestore(folder.id, 'folder') : undefined}
                    onPermanentDelete={currentFolderId === 'trash' ? () => handlePermanentDelete(folder.id, 'folder') : undefined}
                    selectionMode={selectionMode}
                    isSelected={selectedItems.has(folder.id)}
                    onSelect={(selected) => handleItemSelect(folder.id, selected)}
                  />
                ))}
                {filteredFiles.map((file: { id: string; name: string }, index: number) => (
                  <FileItem
                    key={`file-${file.id || index}`}
                    item={file}
                    type="file"
                    onDoubleClick={() => !selectionMode && setPreviewFile(file)}
                    onRename={(name) => handleRename(file.id, name, 'file')}
                    onDelete={() => handleDelete(file.id, 'file')}
                    onPreview={() => setPreviewFile(file)}
                    onShare={currentFolderId !== 'trash' ? () => setShareFile(file) : undefined}
                    isTrash={currentFolderId === 'trash'}
                    onRestore={currentFolderId === 'trash' ? () => handleRestore(file.id, 'file') : undefined}
                    onPermanentDelete={currentFolderId === 'trash' ? () => handlePermanentDelete(file.id, 'file') : undefined}
                    onVersionHistory={currentFolderId !== 'trash' ? () => setVersionFile(file) : undefined}
                    selectionMode={selectionMode}
                    isSelected={selectedItems.has(file.id)}
                    onSelect={(selected) => handleItemSelect(file.id, selected)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredFolders.map((folder: { id: string; name: string }, index: number) => (
                  <div 
                    key={`folder-${folder.id || index}`} 
                    className={`flex items-center p-2 rounded cursor-pointer ${
                      selectedItems.has(folder.id) ? 'bg-blue-100 border border-blue-500' : 'hover:bg-gray-50'
                    }`}
                    onClick={() => {
                      console.log('Folder clicked, selectionMode:', selectionMode);
                      if (selectionMode) {
                        handleItemSelect(folder.id, !selectedItems.has(folder.id));
                      } else {
                        handleFolderDoubleClick(folder);
                      }
                    }}
                  >
                    {selectionMode && (
                      <input
                        type="checkbox"
                        checked={selectedItems.has(folder.id)}
                        onChange={(e) => handleItemSelect(folder.id, e.target.checked)}
                        className="w-4 h-4 text-blue-600 mr-3"
                        onClick={(e) => e.stopPropagation()}
                      />
                    )}
                    <svg className="w-5 h-5 text-blue-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                    </svg>
                    <span className="flex-1 text-sm">{folder.name}</span>
                    <span className="text-xs text-gray-500">Folder</span>
                  </div>
                ))}
                {filteredFiles.map((file: { id: string; name: string; size?: number }, index: number) => (
                  <div 
                    key={`file-${file.id || index}`} 
                    className={`flex items-center p-2 rounded cursor-pointer ${
                      selectedItems.has(file.id) ? 'bg-blue-100 border border-blue-500' : 'hover:bg-gray-50'
                    }`}
                    onClick={() => {
                      if (selectionMode) {
                        handleItemSelect(file.id, !selectedItems.has(file.id));
                      } else {
                        setPreviewFile(file);
                      }
                    }}
                  >
                    {selectionMode && (
                      <input
                        type="checkbox"
                        checked={selectedItems.has(file.id)}
                        onChange={(e) => handleItemSelect(file.id, e.target.checked)}
                        className="w-4 h-4 text-blue-600 mr-3"
                        onClick={(e) => e.stopPropagation()}
                      />
                    )}
                    <svg className="w-5 h-5 text-gray-400 mr-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                    </svg>
                    <span className="flex-1 text-sm">{file.name}</span>
                    <span className="text-xs text-gray-500">{file.size ? `${Math.round(file.size / 1024)} KB` : ''}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Toast Notifications */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
      
      {/* File Preview Modal */}
      {previewFile && (
        <Suspense fallback={<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>}>
          <FilePreview 
            file={previewFile} 
            onClose={() => setPreviewFile(null)} 
          />
        </Suspense>
      )}
      
      {/* Share Modal */}
      {shareFile && (
        <Suspense fallback={<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>}>
          <ShareModal 
            file={shareFile} 
            onClose={() => setShareFile(null)}
            onSuccess={(message) => setToast({ message, type: 'success' })}
            onError={(message) => setToast({ message, type: 'error' })}
          />
        </Suspense>
      )}
      
      {/* Version History Modal */}
      {versionFile && (
        <Suspense fallback={<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div></div>}>
          <VersionHistory 
            file={versionFile} 
            onClose={() => setVersionFile(null)}
            onSuccess={(message) => setToast({ message, type: 'success' })}
            onError={(message) => setToast({ message, type: 'error' })}
          />
        </Suspense>
      )}
    </div>
  );
}