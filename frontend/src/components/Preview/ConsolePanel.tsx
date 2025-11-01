/**
 * ConsolePanel Component
 * Displays console logs and errors from the preview
 */

import React, { useEffect, useRef } from 'react';
import { usePreview } from '../../hooks/usePreview';
import {
  formatTimestamp,
  getConsoleLevelColor,
  getConsoleLevelIcon,
} from '../../utils/preview.utils';

export const ConsolePanel: React.FC = () => {
  const { consoleLogs, isConsoleOpen, clearConsole } = usePreview();
  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (isConsoleOpen && consoleLogs.length > 0) {
      consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [consoleLogs, isConsoleOpen]);

  if (!isConsoleOpen) {
    return null;
  }

  return (
    <div className="h-64 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex flex-col">
      {/* Console Header */}
      <div className="h-10 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-gray-600 dark:text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Console
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-500">
            ({consoleLogs.length} {consoleLogs.length === 1 ? 'log' : 'logs'})
          </span>
        </div>

        <button
          onClick={clearConsole}
          className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          title="Clear console"
        >
          Clear
        </button>
      </div>

      {/* Console Content */}
      <div className="flex-1 overflow-auto p-2 font-mono text-xs">
        {consoleLogs.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-500">
            No console output
          </div>
        ) : (
          <div className="space-y-1">
            {consoleLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-2 px-2 py-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
              >
                {/* Icon */}
                <span className="flex-shrink-0 mt-0.5">
                  {getConsoleLevelIcon(log.level)}
                </span>

                {/* Timestamp */}
                <span className="flex-shrink-0 text-gray-500 dark:text-gray-500 w-16">
                  {formatTimestamp(log.timestamp)}
                </span>

                {/* Message */}
                <span className={`flex-1 ${getConsoleLevelColor(log.level)}`}>
                  {log.message}
                </span>
              </div>
            ))}
            <div ref={consoleEndRef} />
          </div>
        )}
      </div>
    </div>
  );
};
