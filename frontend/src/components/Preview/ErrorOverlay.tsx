/**
 * ErrorOverlay Component
 * Displays runtime errors on top of the preview
 */

import React from 'react';
import { usePreview } from '../../hooks/usePreview';

export const ErrorOverlay: React.FC = () => {
  const { errors, clearErrors } = usePreview();

  if (errors.length === 0) {
    return null;
  }

  // Show only the most recent error
  const latestError = errors[errors.length - 1];

  return (
    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-start justify-center p-8 overflow-auto">
      <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-500 rounded-lg p-6 max-w-2xl w-full shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">❌</span>
            <div>
              <h3 className="text-lg font-semibold text-red-900 dark:text-red-100">
                Runtime Error
              </h3>
              {errors.length > 1 && (
                <p className="text-sm text-red-700 dark:text-red-300">
                  {errors.length} errors detected
                </p>
              )}
            </div>
          </div>

          <button
            onClick={clearErrors}
            className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 transition-colors"
            title="Dismiss error"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Error Message */}
        <div className="mb-4">
          <p className="text-red-900 dark:text-red-100 font-medium text-base">
            {latestError.message}
          </p>
        </div>

        {/* Error Location */}
        {(latestError.filename || latestError.line || latestError.column) && (
          <div className="mb-4 text-sm text-red-800 dark:text-red-200">
            {latestError.filename && <span>{latestError.filename}</span>}
            {latestError.line && (
              <span>
                {' '}at line {latestError.line}
                {latestError.column && `:${latestError.column}`}
              </span>
            )}
          </div>
        )}

        {/* Stack Trace */}
        {latestError.stack && (
          <div className="bg-red-100 dark:bg-red-900/40 rounded p-4 overflow-auto">
            <p className="text-xs font-mono text-red-900 dark:text-red-100 whitespace-pre-wrap">
              {latestError.stack}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex gap-2">
          {errors.length > 1 && (
            <button
              onClick={clearErrors}
              className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Clear All Errors
            </button>
          )}
          <button
            onClick={clearErrors}
            className="px-4 py-2 text-sm font-medium bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
