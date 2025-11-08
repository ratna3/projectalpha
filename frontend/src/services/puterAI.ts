/**
 * Puter.js AI Service
 * 
 * Free, unlimited Claude API access via Puter.js
 * No API keys required, user-pays model
 */

// Extend Window interface to include puter
declare global {
  interface Window {
    puter: {
      ai: {
        chat: (prompt: string, options?: {
          model?: string;
          stream?: boolean;
        }) => Promise<any>;
      };
    };
  }
}

export type ClaudeModel = 
  | 'claude-sonnet-4'
  | 'claude-sonnet-4-5'
  | 'claude-opus-4'
  | 'claude-opus-4-1'
  | 'claude-haiku-4-5';

export interface ClaudeModelInfo {
  id: ClaudeModel;
  name: string;
  description: string;
  speed: 'fastest' | 'fast' | 'balanced' | 'powerful' | 'most-powerful';
  costTier: 'low' | 'medium' | 'high';
}

export const CLAUDE_MODELS: ClaudeModelInfo[] = [
  {
    id: 'claude-haiku-4-5',
    name: 'Claude Haiku 4.5',
    description: 'Fastest model for simple tasks',
    speed: 'fastest',
    costTier: 'low',
  },
  {
    id: 'claude-sonnet-4',
    name: 'Claude Sonnet 4',
    description: 'Balanced performance and speed',
    speed: 'balanced',
    costTier: 'medium',
  },
  {
    id: 'claude-sonnet-4-5',
    name: 'Claude Sonnet 4.5',
    description: 'Advanced reasoning and coding (Recommended)',
    speed: 'fast',
    costTier: 'medium',
  },
  {
    id: 'claude-opus-4',
    name: 'Claude Opus 4',
    description: 'Most powerful for complex tasks',
    speed: 'powerful',
    costTier: 'high',
  },
  {
    id: 'claude-opus-4-1',
    name: 'Claude Opus 4.1',
    description: 'Latest and most capable model',
    speed: 'most-powerful',
    costTier: 'high',
  },
];

export interface ChatResponse {
  content: string;
  model: ClaudeModel;
  timestamp: Date;
}

export interface StreamChunk {
  text: string;
  isComplete: boolean;
}

class PuterAIService {
  private defaultModel: ClaudeModel = 'claude-sonnet-4-5';

  /**
   * Check if Puter.js is loaded
   */
  isAvailable(): boolean {
    return typeof window !== 'undefined' && !!window.puter?.ai?.chat;
  }

  /**
   * Generate code with Claude
   */
  async generateCode(
    prompt: string,
    model: ClaudeModel = this.defaultModel
  ): Promise<ChatResponse> {
    if (!this.isAvailable()) {
      throw new Error('Puter.js is not loaded. Please refresh the page.');
    }

    try {
      const response = await window.puter.ai.chat(prompt, { model });
      
      return {
        content: response.message?.content?.[0]?.text || response.text || '',
        model,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error('Puter AI error:', error);
      throw new Error(`Failed to generate code: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Stream code generation with Claude
   */
  async *streamCode(
    prompt: string,
    model: ClaudeModel = this.defaultModel
  ): AsyncGenerator<StreamChunk> {
    if (!this.isAvailable()) {
      throw new Error('Puter.js is not loaded. Please refresh the page.');
    }

    try {
      const response = await window.puter.ai.chat(prompt, { model, stream: true });
      
      for await (const part of response) {
        yield {
          text: part?.text || '',
          isComplete: false,
        };
      }
      
      yield { text: '', isComplete: true };
    } catch (error) {
      console.error('Puter AI streaming error:', error);
      throw new Error(`Failed to stream code: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Build a comprehensive prompt for React component generation
   */
  buildReactPrompt(description: string, additionalContext?: string): string {
    return `You are an expert React developer. Generate a complete, production-ready React component based on this description:

${description}

${additionalContext ? `\nAdditional Requirements:\n${additionalContext}` : ''}

Requirements:
1. Use modern React 18 with functional components and hooks
2. Use TypeScript for type safety
3. Use TailwindCSS for styling (utility classes)
4. Include proper TypeScript interfaces/types
5. Add proper error handling
6. Make it responsive and accessible
7. Include helpful comments
8. Follow React best practices

Return ONLY the complete React component code with imports, no explanations outside the code. Wrap the code in a tsx code block.`;
  }

  /**
   * Build prompt for full application generation
   */
  buildFullAppPrompt(description: string, preferences?: {
    noColors?: string[];
    framework?: string;
    features?: string[];
  }): string {
    const colorConstraint = preferences?.noColors?.length 
      ? `\n- DO NOT use these colors: ${preferences.noColors.join(', ')}`
      : '';
    
    const frameworkConstraint = preferences?.framework
      ? `\n- DO NOT use ${preferences.framework}`
      : '';

    return `You are an expert full-stack developer. Create a complete React application for:

${description}

Constraints:${colorConstraint}${frameworkConstraint}

Requirements:
1. Generate multiple React components in separate files
2. Use React 18 with TypeScript
3. Use TailwindCSS (utility classes, no purple unless requested)
4. Create a clean, modern UI
5. Include proper routing if needed
6. Add state management with hooks
7. Make it fully responsive
8. Include App.tsx as the main entry point

Return the response in this JSON format:
{
  "files": [
    {
      "path": "src/App.tsx",
      "content": "// complete code here",
      "language": "typescript"
    },
    {
      "path": "src/components/Component.tsx",
      "content": "// complete code here",
      "language": "typescript"
    }
  ],
  "dependencies": ["react-router-dom", "other-packages"],
  "description": "Brief description of what was created"
}`;
  }

  /**
   * Set the default model
   */
  setDefaultModel(model: ClaudeModel): void {
    this.defaultModel = model;
  }

  /**
   * Get the default model
   */
  getDefaultModel(): ClaudeModel {
    return this.defaultModel;
  }
}

export const puterAI = new PuterAIService();
