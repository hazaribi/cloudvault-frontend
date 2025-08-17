'use client';

import { useState, useEffect } from 'react';
import { fileAPI } from '@/lib/fileApi';

interface ShareModalProps {
  file: { id: string; name: string; [key: string]: unknown };
  onClose: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export default function ShareModal({ file, onClose, onSuccess, onError }: ShareModalProps) {
  const [shareLink, setShareLink] = useState<string>('');
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState<'view' | 'edit'>('view');
  const [loading, setLoading] = useState(false);
  const [linkGenerated, setLinkGenerated] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const generateShareLink = async () => {
    setLoading(true);
    try {
      const response = await fileAPI.shareFile(file.id);
      const link = response.data.shareUrl || `${window.location.origin}/share/${response.data.shareToken}`;
      setShareLink(link);
      setLinkGenerated(true);
      onSuccess('Share link generated successfully');
    } catch (error: unknown) {
      console.error('Share error:', error);
      const axiosError = error as { response?: { data?: { error?: string } } };
      onError(axiosError.response?.data?.error || 'Failed to generate share link');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      onSuccess('Link copied to clipboard');
    } catch {
      onError('Failed to copy link');
    }
  };

  const shareViaEmail = async () => {
    if (!email.trim()) {
      onError('Please enter an email address');
      return;
    }

    if (!linkGenerated) {
      await generateShareLink();
    }

    const subject = `Shared file: ${file.name}`;
    const body = `I've shared a file with you: ${file.name}\n\nAccess it here: ${shareLink}`;
    const mailtoLink = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    window.open(mailtoLink);
    onSuccess('Email client opened');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Share &quot;{file.name}&quot;</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Generate Link Section */}
          <div>
            <h4 className="font-medium mb-2">Share Link</h4>
            {!linkGenerated ? (
              <button
                onClick={generateShareLink}
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                    </svg>
                    Generate Share Link
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={shareLink}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                  />
                  <button
                    onClick={copyToClipboard}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm"
                  >
                    Copy
                  </button>
                </div>
                <div className="flex items-center space-x-2 text-xs">
                  <svg className="w-3 h-3 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" />
                  </svg>
                  <span className="text-blue-600 font-medium">Shareable link generated</span>
                </div>
                <button
                  onClick={async () => {
                    try {
                      await fileAPI.unshareFile(file.id);
                      setLinkGenerated(false);
                      setShareLink('');
                      onSuccess('File access revoked');
                    } catch {
                      onError('Failed to revoke access');
                    }
                  }}
                  className="w-full mt-2 px-3 py-2 bg-red-100 text-red-700 text-sm rounded-lg hover:bg-red-200"
                >
                  Revoke Access
                </button>
              </div>
            )}
          </div>

          {/* Share with User Section */}
          <div>
            <h4 className="font-medium mb-2">Share with User</h4>
            <div className="space-y-3">
              <input
                type="email"
                placeholder="Enter email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Permission</label>
                <select
                  value={permission}
                  onChange={(e) => setPermission(e.target.value as 'view' | 'edit')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="view">View only</option>
                  <option value="edit">Can edit</option>
                </select>
              </div>
              
              <button
                onClick={async () => {
                  if (!email.trim()) {
                    onError('Please enter an email address');
                    return;
                  }
                  
                  setLoading(true);
                  try {
                    await fileAPI.shareWithUser(file.id, email.trim(), permission);
                    onSuccess(`File shared with ${email} (${permission} access)`);
                    setEmail('');
                  } catch (error: unknown) {
                    const axiosError = error as { response?: { data?: { error?: string } } };
                    onError(axiosError.response?.data?.error || 'Failed to share file');
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading}
                className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center"
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
                    </svg>
                    Share with User
                  </>
                )}
              </button>
            </div>
          </div>
          
          {/* Email Link Section */}
          <div>
            <h4 className="font-medium mb-2">Send via Email</h4>
            <button
              onClick={shareViaEmail}
              className="w-full bg-blue-100 text-blue-700 py-2 px-4 rounded-lg hover:bg-blue-200 flex items-center justify-center"
            >
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
              </svg>
              Send Link via Email
            </button>
            <p className="text-xs text-gray-500 mt-1">Opens your default email client with the share link</p>
          </div>
        </div>
      </div>
    </div>
  );
}