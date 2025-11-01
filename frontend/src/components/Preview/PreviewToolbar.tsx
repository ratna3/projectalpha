/**
 * PreviewToolbar Component
 * Toolbar for preview controls (device, zoom, refresh)
 */

import React from 'react';
import { usePreview } from '../../hooks/usePreview';
import { DEVICE_PRESETS, ZOOM_LEVELS } from '../../utils/preview.utils';
import type { DeviceType, ZoomLevel } from '../../types/preview.types';

export const PreviewToolbar: React.FC = () => {
  const {
    activeDevice,
    orientation,
    zoomLevel,
    isConsoleOpen,
    setDevice,
    setOrientation,
    setZoom,
    toggleConsole,
    refreshPreview,
    clearConsole,
    clearErrors,
  } = usePreview();

  const handleRefresh = () => {
    clearConsole();
    clearErrors();
    refreshPreview();
  };

  return (
    <div className="h-12 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-between px-4">
      {/* Left: Device Controls */}
      <div className="flex items-center gap-2">
        {/* Device Selector */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          {(Object.keys(DEVICE_PRESETS) as DeviceType[]).map((device) => {
            const preset = DEVICE_PRESETS[device];
            return (
              <button
                key={device}
                onClick={() => setDevice(device)}
                className={`
                  px-3 py-1.5 rounded text-sm font-medium transition-colors
                  ${
                    activeDevice === device
                      ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }
                `}
                title={preset.name}
              >
                <span className="mr-1">{preset.icon}</span>
                <span className="capitalize">{device}</span>
              </button>
            );
          })}
        </div>

        {/* Orientation Toggle (Mobile & Tablet only) */}
        {activeDevice !== 'desktop' && (
          <button
            onClick={() => setOrientation(orientation === 'portrait' ? 'landscape' : 'portrait')}
            className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            title={`Switch to ${orientation === 'portrait' ? 'landscape' : 'portrait'}`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {orientation === 'portrait' ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                  transform="rotate(90 12 12)"
                />
              )}
            </svg>
          </button>
        )}

        {/* Zoom Selector */}
        <select
          value={zoomLevel}
          onChange={(e) => setZoom(Number(e.target.value) as ZoomLevel)}
          className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-none focus:ring-2 focus:ring-blue-500"
        >
          {ZOOM_LEVELS.map((zoom) => (
            <option key={zoom} value={zoom}>
              {Math.round(zoom * 100)}%
            </option>
          ))}
        </select>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Console Toggle */}
        <button
          onClick={toggleConsole}
          className={`
            px-3 py-1.5 text-sm font-medium rounded-lg transition-colors
            ${
              isConsoleOpen
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }
          `}
          title="Toggle Console"
        >
          <svg
            className="w-4 h-4"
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
        </button>

        {/* Refresh Button */}
        <button
          onClick={handleRefresh}
          className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          title="Refresh Preview"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};
