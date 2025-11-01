/**
 * PreviewFrame Component
 * Main iframe container for live preview with hot reload
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { usePreview } from '../../hooks/usePreview';
import { useEditorStore } from '../../store/editorStore';
import { createPreviewHTML } from '../../utils/preview.utils';
import type {
  ConsoleMessage,
  ErrorMessage,
} from '../../types/preview.types';

export const PreviewFrame: React.FC = () => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const {
    previewDimensions,
    zoomLevel,
    isRefreshing,
    addConsoleLog,
    addError,
  } = usePreview();

  const { files } = useEditorStore();

  // Generate preview HTML
  const previewHTML = React.useMemo(() => {
    try {
      return createPreviewHTML(files);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to generate preview:', error);
      return '<html><body><h1>Error generating preview</h1></body></html>';
    }
  }, [files]);

  // Handle messages from iframe
  const handleMessage = useCallback(
    (event: MessageEvent) => {
      // Security: Only accept messages from our iframe
      if (event.source !== iframeRef.current?.contentWindow) {
        return;
      }

      const message = event.data;

      if (!message || typeof message !== 'object' || !message.type) {
        return;
      }

      if (message.type === 'console') {
        const consoleMsg = message as ConsoleMessage;
        addConsoleLog({
          level: consoleMsg.payload.level,
          message: consoleMsg.payload.message,
          args: consoleMsg.payload.args,
        });
        return;
      }

      if (message.type === 'error') {
        const errorMsg = message as ErrorMessage;
        addError({
          message: errorMsg.payload.message,
          stack: errorMsg.payload.stack,
          line: errorMsg.payload.line,
          column: errorMsg.payload.column,
          filename: errorMsg.payload.filename,
        });
        return;
      }

      if (message.type === 'ready') {
        setIsLoading(false);
        return;
      }

      // eslint-disable-next-line no-console
      console.warn('Unknown message type:', message.type);
    },
    [addConsoleLog, addError]
  );

  // Setup message listener
  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [handleMessage]);

  // Hot reload: Update preview when files change
  useEffect(() => {
    // Debounce preview updates
    const timer = setTimeout(() => {
      setIsLoading(true);
      setPreviewKey((prev) => prev + 1);
    }, 500);

    return () => clearTimeout(timer);
  }, [previewHTML]);

  // Force refresh when requested
  useEffect(() => {
    if (isRefreshing) {
      setIsLoading(true);
      setPreviewKey((prev) => prev + 1);
    }
  }, [isRefreshing]);

  return (
    <div className="flex-1 bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-8 overflow-auto">
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/50 dark:bg-gray-900/50 flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
            <p className="text-sm text-gray-600 dark:text-gray-400">Loading preview...</p>
          </div>
        </div>
      )}

      {/* Preview Container with Device Frame */}
      <div
        className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl overflow-hidden"
        style={{
          width: `${previewDimensions.width * zoomLevel}px`,
          height: `${previewDimensions.height * zoomLevel}px`,
          maxWidth: '100%',
          maxHeight: '100%',
        }}
      >
        <iframe
          key={previewKey}
          ref={iframeRef}
          srcDoc={previewHTML}
          sandbox="allow-scripts allow-same-origin allow-modals"
          className="w-full h-full border-none"
          style={{
            transform: `scale(${zoomLevel})`,
            transformOrigin: 'top left',
            width: `${100 / zoomLevel}%`,
            height: `${100 / zoomLevel}%`,
          }}
          title="Preview"
        />
      </div>
    </div>
  );
};
