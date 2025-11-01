/**
 * useEditor Hook
 * 
 * Main hook for editor functionality, combining store state with computed values.
 */

import { useMemo } from 'react';
import { useEditorStore } from '../store/editorStore';
import type { UseEditorReturn } from '../types/editor.types';

export function useEditor(): UseEditorReturn {
  const store = useEditorStore();

  const activeTab = useMemo(
    () => store.openTabs.find((tab) => tab.id === store.activeTabId) || null,
    [store.openTabs, store.activeTabId]
  );

  const hasUnsavedChanges = useMemo(
    () => store.openTabs.some((tab) => tab.isDirty),
    [store.openTabs]
  );

  return {
    ...store,
    activeTab,
    hasUnsavedChanges,
  };
}
