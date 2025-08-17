'use client';

import { useState, useEffect } from 'react';
import { fileAPI } from '@/lib/fileApi';

// Move constants outside component for performance
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif']);
const PDF_EXTENSIONS = new Set(['pdf']);
const TEXT_EXTENSIONS = new Set(['txt', 'md', 'json', 'csv']);
const PREVIEWABLE_EXTENSIONS = new Set([...IMAGE_EXTENSIONS, ...PDF_EXTENSIONS, ...TEXT_EXTENSIONS]);

interface FilePreviewProps {
  file: { id: string; name: string; [key: string]: unknown };
  onClose: () => void;
}

export default function FilePreview({ file, onClose }: FilePreviewProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getFileExtension = (filename: string) => {
    return filename.split('.').pop()?.toLowerCase() || '';
  };

  const isPreviewable = (filename: string) => {
    const ext = getFileExtension(filename);
    return PREVIEWABLE_EXTENSIONS.has(ext);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const loadPreview = async () => {
      if (!isPreviewable(file.name)) {
        setError('Preview not supported for this file type');
        setLoading(false);
        return;
      }

      try {
        const response = await fileAPI.getFileDownloadUrl(file.id);
        const downloadUrl = response.data.downloadUrl || response.data.url;
        
        const ext = getFileExtension(file.name);
        
        if (IMAGE_EXTENSIONS.has(ext)) {
          setContent(downloadUrl);
        } else if (PDF_EXTENSIONS.has(ext)) {
          setContent(downloadUrl);
        } else if (TEXT_EXTENSIONS.has(ext)) {
          const textResponse = await fetch(downloadUrl);
          const text = await textResponse.text();
          setContent(text);
        }
      } catch {
        setError('Failed to load preview');
      } finally {
        setLoading(false);
      }
    };

    loadPreview();
  }, [file.id, file.name]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderPreview = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-96 text-gray-500">
          <div className="text-center">
            <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
            </svg>
            <p>{error}</p>
          </div>
        </div>
      );
    }

    const ext = getFileExtension(file.name);

    if (IMAGE_EXTENSIONS.has(ext)) {
      return (
        <div className="flex items-center justify-center h-96 w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src={content!} 
            alt={file.name} 
            className="max-w-full max-h-full object-contain cursor-zoom-in" 
            onClick={(e) => {
              const img = e.target as HTMLImageElement;
              if (img.style.transform === 'scale(2)') {
                img.style.transform = 'scale(1)';
                img.style.cursor = 'zoom-in';
              } else {
                img.style.transform = 'scale(2)';
                img.style.cursor = 'zoom-out';
              }
            }}
          />
        </div>
      );
    }

    if (PDF_EXTENSIONS.has(ext)) {
      return (
        <div className="h-96">
          <iframe src={content!} className="w-full h-full border-0" title={file.name} />
        </div>
      );
    }

    if (TEXT_EXTENSIONS.has(ext)) {
      return (
        <div className="h-96 overflow-auto bg-gray-50 p-4 rounded">
          <pre className="text-sm text-gray-800 whitespace-pre-wrap">{content}</pre>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold truncate">{file.name}</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
        <div className="p-4">
          {renderPreview()}
        </div>
      </div>
    </div>
  );
}