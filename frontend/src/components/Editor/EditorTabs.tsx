/**
 * EditorTabs Component
 * 
 * Tab bar for managing multiple open files.
 */

import type { EditorTab } from '../../types/editor.types';
import { getFileIcon } from '../../utils/editor.utils';

interface EditorTabsProps {
  tabs: EditorTab[];
  activeTabId: string | null;
  onTabClick: (id: string) => void;
  onTabClose: (id: string) => void;
  onCloseAll?: () => void;
}

export function EditorTabs({
  tabs,
  activeTabId,
  onTabClick,
  onTabClose,
  onCloseAll,
}: EditorTabsProps) {
  if (tabs.length === 0) {
    return (
      <div className="h-10 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center px-4">
        <span className="text-sm text-gray-500 dark:text-gray-400">No files open</span>
      </div>
    );
  }

  return (
    <div className="h-10 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center overflow-x-auto">
      {/* Tabs */}
      <div className="flex flex-1 min-w-0">
        {tabs.map((tab) => (
          <TabItem
            key={tab.id}
            tab={tab}
            isActive={tab.id === activeTabId}
            onClick={() => onTabClick(tab.id)}
            onClose={(e) => {
              e.stopPropagation();
              onTabClose(tab.id);
            }}
          />
        ))}
      </div>

      {/* Actions */}
      {onCloseAll && tabs.length > 1 && (
        <button
          onClick={onCloseAll}
          className="px-3 py-1 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          title="Close All"
        >
          Close All
        </button>
      )}
    </div>
  );
}

interface TabItemProps {
  tab: EditorTab;
  isActive: boolean;
  onClick: () => void;
  onClose: (e: React.MouseEvent) => void;
}

function TabItem({ tab, isActive, onClick, onClose }: TabItemProps) {
  return (
    <button
      onClick={onClick}
      className={`
        group relative flex items-center gap-2 px-3 py-2 text-sm border-r border-gray-200 dark:border-gray-700
        transition-colors min-w-0 max-w-48
        ${
          isActive
            ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
        }
      `}
    >
      {/* File icon */}
      <span className="text-base shrink-0">{getFileIcon(tab.name, 'file')}</span>

      {/* File name */}
      <span className="truncate flex-1">
        {tab.name}
        {tab.isDirty && <span className="ml-1 text-blue-600 dark:text-blue-400">●</span>}
      </span>

      {/* Close button */}
      <button
        onClick={onClose}
        className="shrink-0 p-0.5 rounded hover:bg-gray-300 dark:hover:bg-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
        title="Close"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </button>
  );
}
