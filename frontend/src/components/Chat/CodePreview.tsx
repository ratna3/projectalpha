/**
 * CodePreview Component
 * 
 * Displays code blocks with syntax highlighting and copy functionality.
 */

import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useState } from 'react';
import type { CodeBlock } from '../../types/chat.types';

interface CodePreviewProps {
  codeBlock: CodeBlock;
}

export function CodePreview({ codeBlock }: CodePreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeBlock.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement('textarea');
      textArea.value = codeBlock.code;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="my-2 rounded-lg overflow-hidden border border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between bg-gray-800 px-4 py-2 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          {codeBlock.filename && (
            <span className="text-sm text-gray-300">{codeBlock.filename}</span>
          )}
          <span className="text-xs text-gray-500 uppercase">{codeBlock.language}</span>
        </div>
        <button
          onClick={handleCopy}
          className="px-3 py-1 text-xs bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {/* Code */}
      <div className="overflow-x-auto">
        <SyntaxHighlighter
          language={codeBlock.language}
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            borderRadius: 0,
            fontSize: '14px',
          }}
          showLineNumbers
          startingLineNumber={codeBlock.startLine || 1}
        >
          {codeBlock.code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
