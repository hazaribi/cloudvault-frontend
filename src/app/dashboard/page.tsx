'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import FileExplorer from '@/components/FileExplorer';
import Logo from '@/components/Logo';
import ErrorBoundary from '@/components/ErrorBoundary';
import FileExplorerErrorFallback from '@/components/FileExplorerErrorFallback';
import NewButton from '@/components/NewButton';

export default function DashboardPage() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(() => {
    // Restore folder from URL hash on page load
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.slice(1);
      return hash || null;
    }
    return null;
  });

  useEffect(() => {
    console.log('Dashboard auth check - loading:', loading, 'user:', user);
    if (!loading && !user) {
      console.log('Redirecting to login');
      router.push('/auth/login');
    }
  }, [user, loading, router]);

  if (loading) {
    console.log('Dashboard showing loading state');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    console.log('No user found, returning null');
    return null;
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center space-x-4">
            <Logo size="md" showText={true} />
            
            {/* Search Bar */}
            <div className="hidden md:block ml-8">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search in CloudVault"
                  className="w-96 pl-10 pr-4 py-2 bg-gray-100 border-0 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white"
                />
                <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-gray-700">
                {(user.name || user.email)?.charAt(0).toUpperCase()}
              </span>
            </div>
            <button
              onClick={logout}
              className="text-gray-600 hover:text-gray-900 text-sm font-medium"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Sidebar */}
        <aside className="w-64 border-r border-gray-200 bg-white">
          <div className="p-4">
            <NewButton
              onFileUpload={(files) => {
                const event = new CustomEvent('fileUpload', { detail: files });
                window.dispatchEvent(event);
              }}
              onFolderUpload={(files) => {
                const event = new CustomEvent('folderUpload', { detail: files });
                window.dispatchEvent(event);
              }}
              onNewFolder={() => {
                const event = new CustomEvent('newFolder');
                window.dispatchEvent(event);
              }}
            />
          </div>
          
          <nav className="px-4 space-y-1">
            <button 
              onClick={() => {
                setCurrentFolderId(null);
                window.location.hash = '';
              }}
              className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
              </svg>
              <span>My Drive</span>
            </button>
            <button 
              onClick={() => {
                setCurrentFolderId('shared');
                window.location.hash = 'shared';
              }}
              className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Shared with me</span>
            </button>
            <button 
              onClick={() => {
                setCurrentFolderId('recent');
                window.location.hash = 'recent';
              }}
              className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
              </svg>
              <span>Recent</span>
            </button>
            <button 
              onClick={() => {
                setCurrentFolderId('starred');
                window.location.hash = 'starred';
              }}
              className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
              </svg>
              <span>Starred</span>
            </button>
            <button 
              onClick={() => {
                setCurrentFolderId('trash');
                window.location.hash = 'trash';
              }}
              className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 rounded-lg hover:bg-gray-100"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
                <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h4v1a1 1 0 102 0V3a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm2.5 7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm2.45.707a1 1 0 00.707-1.414L8.586 10l1.071-1.293a1 1 0 00-.707-1.414L7.5 8.586 6.207 7.293a1 1 0 00-1.414 1.414L5.914 10l-1.121 1.293a1 1 0 001.414 1.414L7.5 11.414l1.45 1.293z" clipRule="evenodd" />
              </svg>
              <span>Trash</span>
            </button>
          </nav>
          
          <div className="px-4 mt-8">
            <div className="text-xs text-gray-500 mb-2">Storage</div>
            <div className="bg-gray-200 rounded-full h-2 mb-2">
              <div className="bg-blue-500 h-2 rounded-full" style={{width: '15%'}}></div>
            </div>
            <div className="text-xs text-gray-500">1.5 GB of 15 GB used</div>
          </div>
        </aside>

        {/* File Explorer */}
        <main className="flex-1 bg-gray-50">
          <ErrorBoundary fallback={FileExplorerErrorFallback}>
            <FileExplorer 
              key={user.id} // Force re-render when user changes
              currentFolderId={currentFolderId}
              onFolderChange={setCurrentFolderId}
            />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}