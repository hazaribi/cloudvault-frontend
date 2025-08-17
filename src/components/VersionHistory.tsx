'use client';

import { useState, useEffect } from 'react';
import { fileAPI } from '@/lib/fileApi';

interface Version {
  id: string;
  version: number;
  size: number;
  createdAt: string;
  isCurrent: boolean;
}

interface VersionHistoryProps {
  file: { id: string; name: string; [key: string]: unknown };
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export default function VersionHistory({ file, onClose, onSuccess, onError }: VersionHistoryProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadVersions = async () => {
      try {
        const response = await fileAPI.getFileVersions(file.id);
        setVersions(response.data || []);
      } catch {
        onError('Failed to load version history');
      } finally {
        setLoading(false);
      }
    };

    loadVersions();
  }, [file.id, onError]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleRestore = async (versionId: string, versionNumber: number) => {
    if (!confirm(`Restore to version ${versionNumber}? This will create a new version.`)) return;
    
    try {
      await fileAPI.restoreFileVersion(file.id, versionId);
      onSuccess(`Restored to version ${versionNumber}`);
      onClose();
    } catch {
      onError('Failed to restore version');
    }
  };

  const handleDelete = async (versionId: string, versionNumber: number) => {
    if (!confirm(`Delete version ${versionNumber}? This cannot be undone.`)) return;
    
    try {
      await fileAPI.deleteFileVersion(file.id, versionId);
      setVersions(versions.filter(v => v.id !== versionId));
      onSuccess(`Version ${versionNumber} deleted`);
    } catch {
      onError('Failed to delete version');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Version History - {file.name}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <div className="p-4 max-h-96 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              <p>No version history available</p>
            </div>
          ) : (
            <div className="space-y-3">
              {versions.map((version) => (
                <div key={version.id} className={`border rounded-lg p-4 ${version.isCurrent ? 'bg-blue-50 border-blue-200' : 'bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                        version.isCurrent ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'
                      }`}>
                        v{version.version}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">Version {version.version}</span>
                          {version.isCurrent && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">Current</span>
                          )}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(version.createdAt)} • {formatFileSize(version.size)}
                        </div>
                      </div>
                    </div>
                    
                    {!version.isCurrent && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleRestore(version.id, version.version)}
                          className="px-3 py-1 bg-green-100 text-green-700 text-sm rounded hover:bg-green-200"
                        >
                          Restore
                        </button>
                        <button
                          onClick={() => handleDelete(version.id, version.version)}
                          className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded hover:bg-red-200"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}