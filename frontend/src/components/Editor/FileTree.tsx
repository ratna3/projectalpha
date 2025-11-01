/**
 * FileTree Component
 * 
 * Recursive file tree navigator with expand/collapse functionality.
 */

import { useState } from 'react';
import type { FileNode } from '../../types/editor.types';
import { getFileIcon } from '../../utils/editor.utils';

interface FileTreeProps {
  nodes: FileNode[];
  onFileClick: (node: FileNode) => void;
  onFolderToggle: (path: string) => void;
  activePath?: string;
}

export function FileTree({ nodes, onFileClick, onFolderToggle, activePath }: FileTreeProps) {
  return (
    <div className="space-y-0.5">
      {nodes.map((node) => (
        <FileTreeNode
          key={node.id}
          node={node}
          onFileClick={onFileClick}
          onFolderToggle={onFolderToggle}
          activePath={activePath}
        />
      ))}
    </div>
  );
}

interface FileTreeNodeProps {
  node: FileNode;
  onFileClick: (node: FileNode) => void;
  onFolderToggle: (path: string) => void;
  activePath?: string;
  depth?: number;
}

function FileTreeNode({
  node,
  onFileClick,
  onFolderToggle,
  activePath,
  depth = 0,
}: FileTreeNodeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const isActive = activePath === node.path;
  const isFolder = node.type === 'folder';
  const isExpanded = node.isExpanded;

  const handleClick = () => {
    if (isFolder) {
      onFolderToggle(node.path);
    } else {
      onFileClick(node);
    }
  };

  return (
    <div>
      <button
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`
          w-full flex items-center px-2 py-1 text-sm text-left
          transition-colors duration-150
          ${
            isActive
              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100'
              : isHovered
              ? 'bg-gray-100 dark:bg-gray-700'
              : 'text-gray-700 dark:text-gray-300'
          }
        `}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {/* Expand/Collapse icon for folders */}
        {isFolder && (
          <svg
            className={`w-4 h-4 mr-1 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        )}

        {/* File/Folder icon */}
        <span className="mr-2 text-base">{getFileIcon(node.name, node.type)}</span>

        {/* File/Folder name */}
        <span className="truncate flex-1">{node.name}</span>
      </button>

      {/* Children (if folder is expanded) */}
      {isFolder && isExpanded && node.children && node.children.length > 0 && (
        <div>
          {node.children.map((child) => (
            <FileTreeNode
              key={child.id}
              node={child}
              onFileClick={onFileClick}
              onFolderToggle={onFolderToggle}
              activePath={activePath}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
