/**
 * usePreview Hook
 * Main hook for preview functionality
 */

import { useMemo } from 'react';
import { usePreviewStore } from '../store/previewStore';
import { getDevicePreset, getDeviceDimensions } from '../utils/preview.utils';
import type { UsePreviewReturn } from '../types/preview.types';

export function usePreview(): UsePreviewReturn {
  // Get all store state and actions
  const store = usePreviewStore();

  // Compute current device preset
  const currentPreset = useMemo(
    () => getDevicePreset(store.activeDevice),
    [store.activeDevice]
  );

  // Compute preview dimensions with orientation
  const previewDimensions = useMemo(
    () => getDeviceDimensions(store.activeDevice, store.orientation),
    [store.activeDevice, store.orientation]
  );

  return {
    ...store,
    currentPreset,
    previewDimensions,
  };
}
