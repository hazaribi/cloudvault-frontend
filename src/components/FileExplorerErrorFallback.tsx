'use client';

interface FileExplorerErrorFallbackProps {
  error: Error;
  resetError: () => void;
}

export default function FileExplorerErrorFallback({ error, resetError }: FileExplorerErrorFallbackProps) {
  return (
    <div className="h-full flex items-center justify-center bg-gray-50">
      <div className="text-center space-y-4 p-8">
        <svg className="w-16 h-16 text-red-400 mx-auto" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <h3 className="text-lg font-semibold text-gray-900">File Explorer Error</h3>
        <p className="text-gray-600 max-w-md">
          {error.message || 'Unable to load your files. Please try again.'}
        </p>
        <button
          onClick={resetError}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Reload Files
        </button>
      </div>
    </div>
  );
}