'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { fileAPI } from '@/lib/fileApi';
import FilePreview from '@/components/FilePreview';
import Logo from '@/components/Logo';

export default function SharedFilePage() {
  const params = useParams();
  const token = params.token as string;
  const [file, setFile] = useState<{ id: string; name: string; [key: string]: unknown } | null>(null);
  const [permission, setPermission] = useState<'viewer' | 'editor'>('viewer');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSharedFile = async () => {
      try {
        const response = await fileAPI.getSharedFile(token);
        setFile(response.data.file || response.data);
        setPermission(response.data.permission || 'viewer');
      } catch {
        setError('File not found or link has expired');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      loadSharedFile();
    }
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading shared file...</p>
        </div>
      </div>
    );
  }

  if (error || !file) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">File Not Found</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Logo size="md" showText={true} />
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                Shared file: <span className="font-medium">{file.name}</span>
              </div>
              <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                permission === 'editor' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-blue-100 text-blue-800'
              }`}>
                {permission === 'editor' ? 'Editor' : 'Viewer'}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow">
          {permission === 'editor' && (
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">You have editor access to this file</p>
                <button 
                  onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL}/api/files/${file.id}/download`, '_blank')}
                  className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                >
                  Download
                </button>
              </div>
            </div>
          )}
          <FilePreview 
            file={file} 
            onClose={() => window.close()} 
          />
        </div>
      </main>
    </div>
  );
}