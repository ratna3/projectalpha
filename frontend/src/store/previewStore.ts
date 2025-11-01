/**
 * Preview Store
 * Zustand store for preview state management
 */

import { create } from 'zustand';
import type {
  PreviewStore,
  DeviceType,
  DeviceOrientation,
  ZoomLevel,
  ConsoleLog,
  PreviewError,
} from '../types/preview.types';
import { generateId } from '../utils/preview.utils';

const initialState = {
  activeDevice: 'desktop' as DeviceType,
  orientation: 'portrait' as DeviceOrientation,
  zoomLevel: 1 as ZoomLevel,
  consoleLogs: [] as ConsoleLog[],
  errors: [] as PreviewError[],
  isRefreshing: false,
  isConsoleOpen: false,
};

export const usePreviewStore = create<PreviewStore>((set) => ({
  ...initialState,

  // Device Actions
  setDevice: (device) => {
    set({ activeDevice: device });
  },

  setOrientation: (orientation) => {
    set({ orientation });
  },

  // Zoom Actions
  setZoom: (zoom) => {
    set({ zoomLevel: zoom });
  },

  // Console Actions
  addConsoleLog: (log) => {
    set((state) => ({
      consoleLogs: [
        ...state.consoleLogs,
        {
          ...log,
          id: generateId(),
          timestamp: Date.now(),
        },
      ],
    }));
  },

  clearConsole: () => {
    set({ consoleLogs: [] });
  },

  toggleConsole: () => {
    set((state) => ({ isConsoleOpen: !state.isConsoleOpen }));
  },

  // Error Actions
  addError: (error) => {
    set((state) => ({
      errors: [
        ...state.errors,
        {
          ...error,
          id: generateId(),
          timestamp: Date.now(),
        },
      ],
    }));
  },

  clearErrors: () => {
    set({ errors: [] });
  },

  // Preview Actions
  refreshPreview: () => {
    set({ isRefreshing: true });
    // Reset after a short delay to show loading state
    setTimeout(() => {
      set({ isRefreshing: false });
    }, 300);
  },

  // Reset all state
  reset: () => {
    set(initialState);
  },
}));
