'use client';

import { useState, memo } from 'react';

interface FileItemProps {
  item: { id: string; name: string; [key: string]: unknown };
  type: 'file' | 'folder';
  onDoubleClick: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onPreview?: () => void;
  onShare?: () => void;
  isTrash?: boolean;
  onRestore?: () => void;
  onPermanentDelete?: () => void;
  onVersionHistory?: () => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onSelect?: (selected: boolean) => void;
}

function FileItem({ item, type, onDoubleClick, onRename, onDelete, onPreview, onShare, isTrash, onRestore, onPermanentDelete, onVersionHistory, selectionMode, isSelected, onSelect }: FileItemProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(item.name);
  const [showMenu, setShowMenu] = useState(false);

  const handleRename = () => {
    if (newName.trim() && newName !== item.name) {
      onRename(newName.trim());
    }
    setIsRenaming(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRename();
    } else if (e.key === 'Escape') {
      setNewName(item.name);
      setIsRenaming(false);
    }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    
    if (type === 'folder') {
      return (
        <svg className="w-12 h-12 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
      );
    }
    
    // File type icons
    switch (ext) {
      case 'pdf':
        return <div className="w-12 h-12 bg-red-500 rounded flex items-center justify-center text-white text-xs font-bold">PDF</div>;
      case 'doc':
      case 'docx':
        return <div className="w-12 h-12 bg-blue-600 rounded flex items-center justify-center text-white text-xs font-bold">DOC</div>;
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return <div className="w-12 h-12 bg-green-500 rounded flex items-center justify-center text-white text-xs font-bold">IMG</div>;
      case 'txt':
      case 'md':
        return <div className="w-12 h-12 bg-gray-600 rounded flex items-center justify-center text-white text-xs font-bold">TXT</div>;
      default:
        return (
          <svg className="w-12 h-12 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
          </svg>
        );
    }
  };

  const isPreviewable = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    return ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'txt', 'md', 'json', 'csv'].includes(ext);
  };

  return (
    <div 
      className={`group relative p-3 rounded-lg cursor-pointer transition-colors ${
        isSelected ? 'bg-blue-100 border-2 border-blue-500' : 'hover:bg-gray-50'
      }`}
      onClick={(e) => {
        if (selectionMode && onSelect) {
          e.stopPropagation();
          onSelect(!isSelected);
        }
      }}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        setShowMenu(true);
      }}
    >
      {/* Selection checkbox */}
      {selectionMode && (
        <div className="absolute top-2 left-2 z-10">
          <input
            type="checkbox"
            checked={isSelected || false}
            onChange={(e) => onSelect?.(e.target.checked)}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
      
      {/* File/Folder Icon */}
      <div className="flex flex-col items-center">
        <div className="mb-2">
          {getFileIcon(item.name)}
        </div>
        
        {/* File/Folder Name */}
        <div className="w-full text-center">
          {isRenaming ? (
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onBlur={handleRename}
              onKeyPress={handleKeyPress}
              className="w-full px-1 py-1 text-xs border border-purple-500 rounded text-center focus:outline-none"
              autoFocus
            />
          ) : (
            <div className="relative">
              <p className="text-xs text-gray-900 truncate px-1" title={item.name || 'Unnamed'}>
                {item.name || 'Unnamed'}
              </p>
              {type === 'file' && (item.versionCount as number) > 1 && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 text-white text-xs rounded-full flex items-center justify-center" title={`${item.versionCount} versions`}>
                  {item.versionCount as number}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      
      {/* Context Menu Button */}
      <button
        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-gray-200 transition-opacity"
        onClick={(e) => {
          e.stopPropagation();
          setShowMenu(!showMenu);
        }}
      >
        <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>
      
      {/* Context Menu */}
      {showMenu && (
        <div className="absolute top-8 right-1 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-32">
          {type === 'file' && isPreviewable(item.name) && onPreview && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPreview();
                setShowMenu(false);
              }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
              </svg>
              <span>Preview</span>
            </button>
          )}
          {type === 'file' && onShare && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onShare();
                setShowMenu(false);
              }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
              </svg>
              <span>Share</span>
            </button>
          )}
          {type === 'file' && !isTrash && onVersionHistory && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onVersionHistory();
                setShowMenu(false);
              }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              <span>Version History</span>
            </button>
          )}
          {!isTrash && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsRenaming(true);
                setShowMenu(false);
              }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
              <span>Rename</span>
            </button>
          )}
          {isTrash && onRestore && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRestore();
                setShowMenu(false);
              }}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 text-green-600 flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              <span>Restore</span>
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (isTrash && onPermanentDelete) {
                if (confirm(`Permanently delete "${item.name}"? This cannot be undone.`)) {
                  onPermanentDelete();
                }
              } else {
                onDelete();
              }
              setShowMenu(false);
            }}
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 text-red-600 flex items-center space-x-2"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" clipRule="evenodd" />
              <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 102 0V3h4v1a1 1 0 102 0V3a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 112 0v4a1 1 0 11-2 0V9zm4 0a1 1 0 112 0v4a1 1 0 11-2 0V9z" clipRule="evenodd" />
            </svg>
            <span>{isTrash ? 'Delete Forever' : 'Move to Trash'}</span>
          </button>
        </div>
      )}
      
      {/* Click outside to close menu */}
      {showMenu && (
        <div 
          className="fixed inset-0 z-0" 
          onClick={() => setShowMenu(false)}
        />
      )}
    </div>
  );
}

export default memo(FileItem);