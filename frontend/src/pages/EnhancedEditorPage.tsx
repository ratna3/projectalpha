/**
 * Enhanced Editor Page with Chat Sidebar
 * 
 * Full-featured code editor with:
 * - Chat sidebar on the left for AI interaction
 * - Monaco editor in the center
 * - Live preview on the right
 */

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { puterAI, ClaudeModel } from '../../services/puterAI';
import { ModelSelector } from '../../components/Chat/ModelSelector';
import { CodeEditor, EditorToolbar } from '../../components/Editor';
import { PreviewFrame } from '../../components/Preview';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface EditorFile {
  path: string;
  content: string;
  language: string;
}

export default function EnhancedEditorPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  
  // Chat state
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ClaudeModel>('claude-sonnet-4-5');
  const [isChatOpen, setIsChatOpen] = useState(true);
  
  // Editor state
  const [files, setFiles] = useState<EditorFile[]>([
    {
      path: 'src/App.tsx',
      content: '// Your React app will be generated here...\n// Type your request in the chat!\n\nimport React from \'react\';\n\nfunction App() {\n  return (\n    <div className="min-h-screen bg-gray-100 flex items-center justify-center">\n      <div className="text-center">\n        <h1 className="text-4xl font-bold text-gray-800 mb-4">\n          👋 Welcome to MinimeAI\n        </h1>\n        <p className="text-gray-600">\n          Start chatting to generate your React app!\n        </p>\n      </div>\n    </div>\n  );\n}\n\nexport default App;',
      language: 'typescript',
    },
  ]);
  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [isPreviewVisible, setIsPreviewVisible] = useState(true);

  // Check if Puter.js is available
  useEffect(() => {
    if (!puterAI.isAvailable()) {
      console.warn('Puter.js not loaded yet, waiting...');
      const checkInterval = setInterval(() => {
        if (puterAI.isAvailable()) {
          console.log('Puter.js is now available!');
          clearInterval(checkInterval);
        }
      }, 500);
      
      return () => clearInterval(checkInterval);
    }
  }, []);

  // Handle sending messages
  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim() || isGenerating) return;
    if (!puterAI.isAvailable()) {
      alert('Puter.js is still loading. Please wait a moment and try again.');
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsGenerating(true);

    try {
      // Build the prompt
      const prompt = puterAI.buildFullAppPrompt(inputValue, {
        noColors: ['purple'], // Can be customized based on user preferences
      });

      // Generate code with streaming
      let fullResponse = '';
      const assistantMessageId = (Date.now() + 1).toString();
      
      setMessages(prev => [...prev, {
        id: assistantMessageId,
        role: 'assistant',
        content: '🎨 Generating your app...',
        timestamp: new Date(),
      }]);

      for await (const chunk of puterAI.streamCode(prompt, selectedModel)) {
        if (!chunk.isComplete) {
          fullResponse += chunk.text;
          setMessages(prev => prev.map(msg => 
            msg.id === assistantMessageId 
              ? { ...msg, content: fullResponse || '🎨 Generating your app...' }
              : msg
          ));
        }
      }

      // Parse the response and extract files
      try {
        // Try to parse as JSON first
        const jsonMatch = fullResponse.match(/\{[\s\S]*"files"[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.files && Array.isArray(parsed.files)) {
            setFiles(parsed.files.map((f: any) => ({
              path: f.path || 'src/Component.tsx',
              content: f.content || '',
              language: f.language || 'typescript',
            })));
            
            setMessages(prev => prev.map(msg => 
              msg.id === assistantMessageId 
                ? { ...msg, content: `✅ Generated ${parsed.files.length} file(s)!\n\n${parsed.description || 'Your app is ready!'}` }
                : msg
            ));
          }
        } else {
          // Extract code blocks if JSON parsing fails
          const codeBlockRegex = /```(?:tsx?|typescript|javascript)?\n([\s\S]*?)```/g;
          const matches = [...fullResponse.matchAll(codeBlockRegex)];
          
          if (matches.length > 0) {
            const extractedFiles = matches.map((match, index) => ({
              path: `src/${index === 0 ? 'App' : 'Component' + index}.tsx`,
              content: match[1].trim(),
              language: 'typescript' as const,
            }));
            
            setFiles(extractedFiles);
            setMessages(prev => prev.map(msg => 
              msg.id === assistantMessageId 
                ? { ...msg, content: `✅ Generated ${extractedFiles.length} file(s)!\n\nI've created your React components. Check the editor to see the code!` }
                : msg
            ));
          }
        }
      } catch (parseError) {
        console.error('Failed to parse AI response:', parseError);
        setMessages(prev => prev.map(msg => 
          msg.id === assistantMessageId 
            ? { ...msg, content: `⚠️ Generated code, but had trouble parsing the structure. Here's what I got:\n\n${fullResponse.slice(0, 500)}...` }
            : msg
        ));
      }

    } catch (error) {
      console.error('Generation error:', error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: `❌ Error: ${error instanceof Error ? error.message : 'Failed to generate code'}`,
        timestamp: new Date(),
      }]);
    } finally {
      setIsGenerating(false);
    }
  }, [inputValue, selectedModel, isGenerating]);

  // Handle Enter key
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Update active file content
  const handleContentChange = (newContent: string) => {
    setFiles(prev => prev.map((file, index) => 
      index === activeFileIndex ? { ...file, content: newContent } : file
    ));
  };

  return (
    <div className="h-screen flex overflow-hidden bg-gray-50 dark:bg-gray-900">
      {/* Chat Sidebar */}
      <div className={`${isChatOpen ? 'w-80' : 'w-0'} transition-all duration-300 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col overflow-hidden`}>
        {isChatOpen && (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  💬 AI Assistant
                </h2>
                <button
                  onClick={() => setIsChatOpen(false)}
                  className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <ModelSelector
                selectedModel={selectedModel}
                onModelChange={setSelectedModel}
                compact
              />
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">🚀</div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Start chatting to generate your React app!
                  </p>
                  <div className="mt-4 text-xs text-gray-500 dark:text-gray-500 space-y-1">
                    <p>Try: "Make me a todo app"</p>
                    <p>Try: "Create a portfolio website"</p>
                    <p>Try: "Build a calculator"</p>
                  </div>
                </div>
              )}
              
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-2 ${
                      message.role === 'user'
                        ? 'bg-purple-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                    }`}
                  >
                    <div className="text-sm whitespace-pre-wrap break-words">
                      {message.content}
                    </div>
                    <div className={`text-xs mt-1 ${message.role === 'user' ? 'text-purple-100' : 'text-gray-500 dark:text-gray-400'}`}>
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}

              {isGenerating && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 dark:bg-gray-700 rounded-lg px-4 py-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex gap-2">
                <textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Describe your app... (Enter to send)"
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                  rows={3}
                  disabled={isGenerating}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isGenerating}
                  className="px-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Toggle Chat Button (when closed) */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="absolute left-4 top-4 z-10 p-2 bg-purple-500 text-white rounded-lg shadow-lg hover:bg-purple-600 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </button>
      )}

      {/* Editor & Preview */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="h-12 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {files.map((file, index) => (
              <button
                key={index}
                onClick={() => setActiveFileIndex(index)}
                className={`px-3 py-1 text-sm rounded transition-colors ${
                  index === activeFileIndex
                    ? 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                📄 {file.path.split('/').pop()}
              </button>
            ))}
          </div>
          
          <button
            onClick={() => setIsPreviewVisible(!isPreviewVisible)}
            className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
          >
            {isPreviewVisible ? '👁️ Hide Preview' : '👁️ Show Preview'}
          </button>
        </div>

        {/* Editor & Preview Container */}
        <div className="flex-1 flex overflow-hidden">
          {/* Monaco Editor */}
          <div className={`${isPreviewVisible ? 'w-1/2' : 'w-full'} border-r border-gray-200 dark:border-gray-700`}>
            <CodeEditor
              value={files[activeFileIndex]?.content || ''}
              onChange={handleContentChange}
              language={files[activeFileIndex]?.language || 'typescript'}
              path={files[activeFileIndex]?.path}
            />
          </div>

          {/* Live Preview */}
          {isPreviewVisible && (
            <div className="w-1/2 bg-white dark:bg-gray-800">
              <PreviewFrame
                code={files.find(f => f.path.includes('App'))?.content || files[0]?.content || ''}
                refreshKey={files[activeFileIndex]?.content || ''}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
