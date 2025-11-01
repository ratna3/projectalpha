/**
 * EditorPage
 * 
 * Enhanced code editor with file tree, tabs, Monaco editor, and live preview.
 */

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useEditor } from '../hooks/useEditor';
import { FileTree, EditorTabs, EditorToolbar, CodeEditor } from '../components/Editor';
import { PreviewToolbar, PreviewFrame, ConsolePanel, ErrorOverlay } from '../components/Preview';

export default function EditorPage() {
  const { projectId } = useParams();
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);
  const {
    files,
    openTabs,
    activeTabId,
    activeTab,
    isTreeVisible,
    hasUnsavedChanges,
    openFile,
    closeTab,
    closeAllTabs,
    setActiveTab,
    updateTabContent,
    saveTab,
    saveAllTabs,
    toggleFolder,
    toggleTreeVisibility,
    formatCode,
  } = useEditor();

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S or Cmd+S - Save current tab
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (activeTabId) {
          saveTab(activeTabId);
        }
      }

      // Ctrl+K S - Save all tabs
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        const nextKey = () => {
          const handler = (e2: KeyboardEvent) => {
            if (e2.key === 's') {
              e2.preventDefault();
              saveAllTabs();
            }
            window.removeEventListener('keydown', handler);
          };
          window.addEventListener('keydown', handler);
          setTimeout(() => window.removeEventListener('keydown', handler), 1000);
        };
        nextKey();
      }

      // Shift+Alt+F - Format code
      if (e.shiftKey && e.altKey && e.key === 'f') {
        e.preventDefault();
        if (activeTabId) {
          formatCode(activeTabId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, saveTab, saveAllTabs, formatCode]);

  // Warn before leaving if there are unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleSave = () => {
    if (activeTabId) {
      saveTab(activeTabId);
    }
  };

  const handleFormat = () => {
    if (activeTabId) {
      formatCode(activeTabId);
    }
  };

  const handleContentChange = (value: string) => {
    if (activeTabId) {
      updateTabContent(activeTabId, value);
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Toolbar */}
      <div className="flex">
        <EditorToolbar
          hasUnsavedChanges={hasUnsavedChanges}
          onSave={handleSave}
          onSaveAll={saveAllTabs}
          onFormat={handleFormat}
          onToggleTree={toggleTreeVisibility}
          isTreeVisible={isTreeVisible}
          fileName={activeTab?.name}
        />
        {isPreviewVisible && (
          <button
            onClick={() => setIsPreviewVisible(false)}
            className="px-4 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border-l border-gray-200 dark:border-gray-700"
            title="Hide Preview"
          >
            Hide Preview
          </button>
        )}
        {!isPreviewVisible && (
          <button
            onClick={() => setIsPreviewVisible(true)}
            className="px-4 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border-l border-gray-200 dark:border-gray-700"
            title="Show Preview"
          >
            Show Preview
          </button>
        )}
      </div>

      {/* Main content */}
      <div className="flex-1 flex min-h-0">
        {/* File Tree Sidebar */}
        {isTreeVisible && (
          <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-auto">
            <div className="p-3 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {projectId || 'Explorer'}
              </h3>
            </div>
            <div className="p-2">
              <FileTree
                nodes={files}
                onFileClick={openFile}
                onFolderToggle={toggleFolder}
                activePath={activeTab?.path}
              />
            </div>
          </div>
        )}

        {/* Editor Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Tabs */}
          <EditorTabs
            tabs={openTabs}
            activeTabId={activeTabId}
            onTabClick={setActiveTab}
            onTabClose={closeTab}
            onCloseAll={closeAllTabs}
          />

          {/* Split View: Editor + Preview */}
          <div className="flex-1 flex min-h-0">
            {/* Editor */}
            <div className={`${isPreviewVisible ? 'w-1/2' : 'w-full'} flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700`}>
              {activeTab ? (
                <CodeEditor
                  value={activeTab.content}
                  language={activeTab.language}
                  onChange={handleContentChange}
                  onSave={handleSave}
                  onFormat={handleFormat}
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="text-6xl mb-4">📝</div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                      No file open
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400">
                      Select a file from the tree to start editing
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Preview Panel */}
            {isPreviewVisible && (
              <div className="w-1/2 flex flex-col bg-gray-50 dark:bg-gray-900 relative">
                {/* Preview Toolbar */}
                <PreviewToolbar />

                {/* Preview Frame */}
                <div className="flex-1 relative">
                  <PreviewFrame />
                  <ErrorOverlay />
                </div>

                {/* Console Panel */}
                <ConsolePanel />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

