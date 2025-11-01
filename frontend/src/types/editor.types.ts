/**
 * Editor Type Definitions
 * 
 * Types for file tree, tabs, and editor state management.
 */

export type FileType = 'file' | 'folder';

export interface FileNode {
  id: string;
  name: string;
  path: string;
  type: FileType;
  content?: string;
  language?: string;
  children?: FileNode[];
  isExpanded?: boolean;
}

export interface EditorTab {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
  isDirty: boolean;
  savedContent?: string;
}

export interface EditorState {
  files: FileNode[];
  openTabs: EditorTab[];
  activeTabId: string | null;
  isTreeVisible: boolean;
}

export interface EditorActions {
  // File operations
  openFile: (node: FileNode) => void;
  createFile: (parentPath: string, name: string, type: FileType) => void;
  deleteFile: (path: string) => void;
  renameFile: (path: string, newName: string) => void;
  
  // Tab operations
  closeTab: (id: string) => void;
  closeAllTabs: () => void;
  closeOtherTabs: (id: string) => void;
  setActiveTab: (id: string) => void;
  
  // Content operations
  updateTabContent: (id: string, content: string) => void;
  saveTab: (id: string) => void;
  saveAllTabs: () => void;
  
  // Tree operations
  toggleFolder: (path: string) => void;
  toggleTreeVisibility: () => void;
  
  // Editor operations
  formatCode: (id: string) => Promise<void>;
}

export interface UseEditorReturn extends EditorState, EditorActions {
  activeTab: EditorTab | null;
  hasUnsavedChanges: boolean;
}

export type EditorLanguage = 
  | 'javascript'
  | 'typescript'
  | 'jsx'
  | 'tsx'
  | 'json'
  | 'css'
  | 'scss'
  | 'html'
  | 'markdown'
  | 'yaml'
  | 'xml'
  | 'sql'
  | 'python'
  | 'plaintext';

export interface EditorOptions {
  theme?: 'vs-dark' | 'light';
  fontSize?: number;
  tabSize?: number;
  minimap?: boolean;
  lineNumbers?: 'on' | 'off' | 'relative';
  wordWrap?: 'on' | 'off';
  formatOnSave?: boolean;
  autoSave?: boolean;
  autoSaveDelay?: number;
}
