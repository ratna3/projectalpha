/**
 * EditorToolbar Component
 * 
 * Toolbar with actions like save, format, and settings.
 */

interface EditorToolbarProps {
  hasUnsavedChanges: boolean;
  onSave: () => void;
  onSaveAll: () => void;
  onFormat: () => void;
  onToggleTree: () => void;
  isTreeVisible: boolean;
  fileName?: string;
}

export function EditorToolbar({
  hasUnsavedChanges,
  onSave,
  onSaveAll,
  onFormat,
  onToggleTree,
  isTreeVisible,
  fileName,
}: EditorToolbarProps) {
  return (
    <div className="h-12 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-4">
      {/* Left side - File info */}
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleTree}
          className="p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title={isTreeVisible ? 'Hide File Tree' : 'Show File Tree'}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>

        {fileName && (
          <div className="text-sm text-gray-700 dark:text-gray-300">
            <span className="font-medium">{fileName}</span>
            {hasUnsavedChanges && (
              <span className="ml-2 text-blue-600 dark:text-blue-400">● Unsaved</span>
            )}
          </div>
        )}
      </div>

      {/* Right side - Actions */}
      <div className="flex items-center gap-2">
        <ToolbarButton
          onClick={onFormat}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
          }
          label="Format"
          disabled={!fileName}
          shortcut="Shift+Alt+F"
        />

        <ToolbarButton
          onClick={onSave}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
              />
            </svg>
          }
          label="Save"
          disabled={!fileName || !hasUnsavedChanges}
          shortcut="Ctrl+S"
        />

        <ToolbarButton
          onClick={onSaveAll}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 7h.01"
              />
            </svg>
          }
          label="Save All"
          disabled={!hasUnsavedChanges}
          shortcut="Ctrl+K S"
        />
      </div>
    </div>
  );
}

interface ToolbarButtonProps {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
  shortcut?: string;
}

function ToolbarButton({ onClick, icon, label, disabled, shortcut }: ToolbarButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-2 px-3 py-1.5 text-sm rounded hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
      title={shortcut ? `${label} (${shortcut})` : label}
    >
      {icon}
      <span className="hidden md:inline">{label}</span>
    </button>
  );
}
