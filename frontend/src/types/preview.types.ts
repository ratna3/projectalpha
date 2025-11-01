/**
 * Preview System Types
 * Defines interfaces for live preview, device modes, console logs, and error handling
 */

// Device Types
export type DeviceType = 'mobile' | 'tablet' | 'desktop';
export type DeviceOrientation = 'portrait' | 'landscape';

// Device Preset Interface
export interface DevicePreset {
  name: string;
  type: DeviceType;
  width: number;
  height: number;
  userAgent?: string;
  icon: string;
}

// Console Log Levels
export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error';

// Console Log Interface
export interface ConsoleLog {
  id: string;
  level: ConsoleLevel;
  message: string;
  args: unknown[];
  timestamp: number;
}

// Preview Error Interface
export interface PreviewError {
  id: string;
  message: string;
  stack?: string;
  line?: number;
  column?: number;
  filename?: string;
  timestamp: number;
}

// Zoom Levels
export type ZoomLevel = 0.5 | 0.75 | 1 | 1.25 | 1.5;

// Preview State Interface
export interface PreviewState {
  activeDevice: DeviceType;
  orientation: DeviceOrientation;
  zoomLevel: ZoomLevel;
  consoleLogs: ConsoleLog[];
  errors: PreviewError[];
  isRefreshing: boolean;
  isConsoleOpen: boolean;
}

// Preview Actions Interface
export interface PreviewActions {
  setDevice: (device: DeviceType) => void;
  setOrientation: (orientation: DeviceOrientation) => void;
  setZoom: (zoom: ZoomLevel) => void;
  addConsoleLog: (log: Omit<ConsoleLog, 'id' | 'timestamp'>) => void;
  addError: (error: Omit<PreviewError, 'id' | 'timestamp'>) => void;
  clearConsole: () => void;
  clearErrors: () => void;
  toggleConsole: () => void;
  refreshPreview: () => void;
  reset: () => void;
}

// Combined Preview Store Type
export type PreviewStore = PreviewState & PreviewActions;

// Hook Return Type
export interface UsePreviewReturn extends PreviewStore {
  currentPreset: DevicePreset;
  previewDimensions: {
    width: number;
    height: number;
  };
}

// Preview Options
export interface PreviewOptions {
  enableHotReload?: boolean;
  reloadDelay?: number;
  sandboxPermissions?: string[];
}

// PostMessage Types for iframe communication
export type PreviewMessageType = 'console' | 'error' | 'ready';

export interface PreviewMessage {
  type: PreviewMessageType;
  payload: unknown;
}

export interface ConsoleMessage extends PreviewMessage {
  type: 'console';
  payload: {
    level: ConsoleLevel;
    message: string;
    args: unknown[];
  };
}

export interface ErrorMessage extends PreviewMessage {
  type: 'error';
  payload: {
    message: string;
    stack?: string;
    line?: number;
    column?: number;
    filename?: string;
  };
}

export interface ReadyMessage extends PreviewMessage {
  type: 'ready';
  payload: null;
}
