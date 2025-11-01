import { useParams } from 'react-router-dom';
import { Editor } from '@monaco-editor/react';
import { useTheme } from '../components/providers/ThemeProvider';
import { useState } from 'react';

export default function EditorPage() {
  const { projectId } = useParams();
  const { actualTheme } = useTheme();
  const [code, setCode] = useState(
    '// Welcome to MinimeAI Editor\n// Start coding or let AI generate code for you!\n\nfunction hello() {\n  console.log("Because who cares about frontend, right?");\n}\n\nhello();'
  );

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <div className="border-b bg-background p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              {projectId ? `Project: ${projectId}` : 'New Project'}
            </h2>
            <p className="text-sm text-muted-foreground">
              Monaco Editor - VS Code's powerful editor
            </p>
          </div>
          <div className="flex gap-2">
            <button className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 border border-input hover:bg-accent hover:text-accent-foreground h-9 px-4">
              Format
            </button>
            <button className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 bg-primary-600 text-white hover:bg-primary-700 h-9 px-4">
              Run Code
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex">
        <div className="flex-1 border-r">
          <Editor
            height="100%"
            defaultLanguage="typescript"
            defaultValue={code}
            theme={actualTheme === 'dark' ? 'vs-dark' : 'light'}
            onChange={value => setCode(value || '')}
            options={{
              minimap: { enabled: true },
              fontSize: 14,
              lineNumbers: 'on',
              roundedSelection: false,
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: 'on',
              formatOnPaste: true,
              formatOnType: true,
            }}
          />
        </div>

        <div className="w-96 bg-card p-4 overflow-auto">
          <h3 className="text-sm font-semibold mb-4">AI Assistant</h3>
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-muted">
              <p className="text-sm">
                👋 Hi! I'm your AI assistant. Ask me to generate code, components, or entire
                applications!
              </p>
            </div>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Describe what you want to build..."
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 bg-primary-600 text-white hover:bg-primary-700 h-9 px-4">
                Generate
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
