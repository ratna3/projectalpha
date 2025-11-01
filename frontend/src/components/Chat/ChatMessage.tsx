/**
 * ChatMessage Component
 * 
 * Displays a single chat message with markdown and code support.
 */

import { formatDistanceToNow } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import { CodePreview } from './CodePreview';
import type { Message } from '../../types/chat.types';

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  // Extract code blocks from markdown
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
  const matches = [...message.content.matchAll(codeBlockRegex)];
  
  const codeBlocks = matches.map((match) => ({
    language: match[1] || 'plaintext',
    code: match[2].trim(),
  }));

  // Remove code blocks from content for markdown rendering
  let textContent = message.content;
  codeBlockRegex.lastIndex = 0; // Reset regex
  textContent = textContent.replace(codeBlockRegex, `__CODE_BLOCK_${codeBlocks.length > 0 ? 'PLACEHOLDER' : ''}__`);

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 ${
        isSystem ? 'justify-center' : ''
      }`}
    >
      <div
        className={`max-w-[80%] ${
          isUser
            ? 'bg-blue-600 text-white rounded-lg rounded-tr-none'
            : isSystem
            ? 'bg-yellow-100 dark:bg-yellow-900 text-gray-900 dark:text-gray-100 rounded-lg'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg rounded-tl-none'
        } px-4 py-3 shadow-sm`}
      >
        {/* Message content */}
        <div className="prose dark:prose-invert max-w-none">
          <ReactMarkdown
            components={{
              // Custom rendering for paragraphs
              p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
              // Custom rendering for code (inline)
              code: ({ children }) => (
                <code className={`${
                  isUser ? 'bg-blue-700' : 'bg-gray-200 dark:bg-gray-700'
                } px-1 py-0.5 rounded text-sm`}>
                  {children}
                </code>
              ),
              // Custom rendering for lists
              ul: ({ children }) => <ul className="list-disc list-inside mb-2">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal list-inside mb-2">{children}</ol>,
            }}
          >
            {textContent}
          </ReactMarkdown>
        </div>

        {/* Code blocks */}
        {codeBlocks.length > 0 && (
          <div className="mt-3 -mx-4 -mb-3">
            {codeBlocks.map((block, index) => (
              <CodePreview
                key={index}
                codeBlock={block}
              />
            ))}
          </div>
        )}

        {/* Metadata */}
        <div className={`flex items-center justify-between mt-2 text-xs ${
          isUser ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
        }`}>
          <span>
            {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
          </span>
          
          {message.status === 'sending' && (
            <span className="italic">Sending...</span>
          )}
          
          {message.status === 'error' && (
            <span className="text-red-400">Failed to send</span>
          )}
          
          {message.metadata?.tokens && (
            <span>{message.metadata.tokens} tokens</span>
          )}
        </div>

        {/* Error message */}
        {message.error && (
          <div className="mt-2 text-xs text-red-400 bg-red-900/20 px-2 py-1 rounded">
            {message.error}
          </div>
        )}
      </div>
    </div>
  );
}
