/**
 * Editor Utilities
 * 
 * Helper functions for language detection, file icons, and formatting.
 */

import type { EditorLanguage } from '../types/editor.types';
import prettier from 'prettier';
import parserBabel from 'prettier/parser-babel';
import parserTypescript from 'prettier/parser-typescript';
import parserHtml from 'prettier/parser-html';
import parserCss from 'prettier/parser-postcss';
import parserMarkdown from 'prettier/parser-markdown';

/**
 * Get language from file extension
 */
export function getLanguageFromPath(path: string): EditorLanguage {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  
  const languageMap: Record<string, EditorLanguage> = {
    'js': 'javascript',
    'mjs': 'javascript',
    'cjs': 'javascript',
    'ts': 'typescript',
    'tsx': 'tsx',
    'jsx': 'jsx',
    'json': 'json',
    'css': 'css',
    'scss': 'scss',
    'sass': 'scss',
    'html': 'html',
    'htm': 'html',
    'md': 'markdown',
    'markdown': 'markdown',
    'yml': 'yaml',
    'yaml': 'yaml',
    'xml': 'xml',
    'svg': 'xml',
    'sql': 'sql',
    'py': 'python',
  };
  
  return languageMap[ext] || 'plaintext';
}

/**
 * Get file icon emoji based on file type
 */
export function getFileIcon(name: string, type: 'file' | 'folder'): string {
  if (type === 'folder') return '📁';
  
  const ext = name.split('.').pop()?.toLowerCase() || '';
  
  const iconMap: Record<string, string> = {
    // JavaScript/TypeScript
    'js': '🟨',
    'jsx': '⚛️',
    'ts': '🟦',
    'tsx': '⚛️',
    'json': '⚙️',
    
    // Styles
    'css': '🎨',
    'scss': '🎨',
    'sass': '🎨',
    
    // Markup
    'html': '🌐',
    'xml': '📋',
    'svg': '🎨',
    
    // Documentation
    'md': '📝',
    'txt': '📄',
    
    // Config
    'config': '⚙️',
    'env': '🔐',
    'gitignore': '🚫',
    'editorconfig': '⚙️',
    'eslintrc': '🔍',
    'prettierrc': '✨',
    
    // Build
    'package': '📦',
    'dockerfile': '🐳',
    'yml': '⚙️',
    'yaml': '⚙️',
    
    // Data
    'sql': '🗄️',
    'db': '🗄️',
    
    // Programming
    'py': '🐍',
    'java': '☕',
    'go': '🐹',
    'rs': '🦀',
  };
  
  // Check for special filenames
  if (name === 'package.json') return '📦';
  if (name === 'tsconfig.json') return '🟦';
  if (name === 'README.md') return '📖';
  if (name.startsWith('.env')) return '🔐';
  if (name.includes('config')) return '⚙️';
  
  return iconMap[ext] || '📄';
}

/**
 * Format code using Prettier
 */
export async function formatCode(code: string, language: EditorLanguage): Promise<string> {
  try {
    let parser: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let plugins: any[];
    
    switch (language) {
      case 'javascript':
      case 'jsx':
        parser = 'babel';
        plugins = [parserBabel];
        break;
        
      case 'typescript':
      case 'tsx':
        parser = 'typescript';
        plugins = [parserTypescript];
        break;
        
      case 'json':
        parser = 'json';
        plugins = [parserBabel];
        break;
        
      case 'css':
      case 'scss':
        parser = 'css';
        plugins = [parserCss];
        break;
        
      case 'html':
        parser = 'html';
        plugins = [parserHtml];
        break;
        
      case 'markdown':
        parser = 'markdown';
        plugins = [parserMarkdown];
        break;
        
      default:
        // Return original code if language not supported
        return code;
    }
    
    const formatted = await prettier.format(code, {
      parser,
      plugins,
      semi: true,
      singleQuote: true,
      tabWidth: 2,
      trailingComma: 'es5',
      printWidth: 80,
      arrowParens: 'always',
    });
    
    return formatted;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to format code:', error);
    return code; // Return original code if formatting fails
  }
}

/**
 * Generate unique file ID
 */
export function generateFileId(): string {
  return `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Check if file has unsaved changes
 */
export function hasUnsavedChanges(currentContent: string, savedContent?: string): boolean {
  return savedContent !== undefined && currentContent !== savedContent;
}

/**
 * Get file name from path
 */
export function getFileNameFromPath(path: string): string {
  return path.split('/').pop() || path;
}

/**
 * Get parent path
 */
export function getParentPath(path: string): string {
  const parts = path.split('/');
  parts.pop();
  return parts.join('/') || '/';
}

/**
 * Validate file name
 */
export function isValidFileName(name: string): boolean {
  // No empty names, no special characters except dots, dashes, underscores
  return /^[a-zA-Z0-9._-]+$/.test(name);
}
