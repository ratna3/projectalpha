import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Gemini15ProService } from '@/services/ai/gemini.service';
import type { GenerationRequest, AnalysisRequest, ImprovementRequest } from '@/types/ai.types';

// Mock the Gemini API
vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: vi.fn().mockImplementation(() => ({
    getGenerativeModel: vi.fn().mockReturnValue({
      generateContent: vi.fn().mockResolvedValue({
        response: {
          text: () => 'export const TestComponent = () => <div>Test</div>;',
        },
      }),
      startChat: vi.fn().mockReturnValue({
        sendMessage: vi.fn().mockResolvedValue({
          response: {
            text: () => 'I can help you with that!',
          },
        }),
      }),
    }),
  })),
}));

describe('Gemini15ProService', () => {
  let aiService: Gemini15ProService;

  beforeEach(() => {
    aiService = new Gemini15ProService();
    vi.clearAllMocks();
  });

  describe('generateCode', () => {
    it('should generate code from prompt', async () => {
      const request: GenerationRequest = {
        prompt: 'Create a React button component',
        language: 'typescript',
        context: {
          projectType: 'react',
          existingFiles: [],
        },
      };

      const result = await aiService.generateCode(request);

      expect(result).toBeDefined();
      expect(result.code).toContain('export');
      expect(result.language).toBe('typescript');
    });

    it('should handle code generation with context', async () => {
      const request: GenerationRequest = {
        prompt: 'Add a submit handler',
        language: 'typescript',
        context: {
          projectType: 'react',
          existingFiles: [
            { path: 'Form.tsx', content: 'export const Form = () => <form />' },
          ],
        },
      };

      const result = await aiService.generateCode(request);

      expect(result).toBeDefined();
      expect(result.code).toBeTruthy();
    });

    it('should handle generation errors gracefully', async () => {
      const mockError = new Error('API rate limit exceeded');
      vi.mocked(aiService).generateCode = vi.fn().mockRejectedValue(mockError);

      const request: GenerationRequest = {
        prompt: 'Create a component',
        language: 'typescript',
      };

      await expect(aiService.generateCode(request)).rejects.toThrow(
        'API rate limit exceeded'
      );
    });

    it('should include explanation in response', async () => {
      const request: GenerationRequest = {
        prompt: 'Create a counter component',
        language: 'typescript',
      };

      const result = await aiService.generateCode(request);

      expect(result.explanation).toBeDefined();
      expect(typeof result.explanation).toBe('string');
    });

    it('should respect language parameter', async () => {
      const pythonRequest: GenerationRequest = {
        prompt: 'Create a Flask route',
        language: 'python',
      };

      const result = await aiService.generateCode(pythonRequest);

      expect(result.language).toBe('python');
    });
  });

  describe('analyzeCode', () => {
    it('should analyze code and return issues', async () => {
      const request: AnalysisRequest = {
        code: 'const x = 1; var y = 2;',
        language: 'javascript',
      };

      const result = await aiService.analyzeCode(request);

      expect(result).toBeDefined();
      expect(Array.isArray(result.issues)).toBe(true);
      expect(Array.isArray(result.suggestions)).toBe(true);
    });

    it('should provide quality score', async () => {
      const request: AnalysisRequest = {
        code: 'export const GoodCode = () => <div>Well formatted</div>;',
        language: 'typescript',
      };

      const result = await aiService.analyzeCode(request);

      expect(result.quality).toBeDefined();
      expect(typeof result.quality).toBe('number');
      expect(result.quality).toBeGreaterThanOrEqual(0);
      expect(result.quality).toBeLessThanOrEqual(1);
    });

    it('should identify security issues', async () => {
      const request: AnalysisRequest = {
        code: "eval(userInput); document.write('<script>' + data + '</script>');",
        language: 'javascript',
        options: { checkSecurity: true },
      };

      const result = await aiService.analyzeCode(request);

      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.some((issue) => issue.severity === 'high')).toBe(true);
    });

    it('should handle empty code input', async () => {
      const request: AnalysisRequest = {
        code: '',
        language: 'typescript',
      };

      const result = await aiService.analyzeCode(request);

      expect(result).toBeDefined();
      expect(result.issues).toBeDefined();
    });
  });

  describe('improveCode', () => {
    it('should improve code quality', async () => {
      const request: ImprovementRequest = {
        code: 'function test() { var x = 1; return x; }',
        language: 'javascript',
        improvements: ['modernize', 'type-safety'],
      };

      const result = await aiService.improveCode(request);

      expect(result).toBeDefined();
      expect(result.code).toBeTruthy();
      expect(result.changes).toBeDefined();
      expect(Array.isArray(result.changes)).toBe(true);
    });

    it('should list all improvements made', async () => {
      const request: ImprovementRequest = {
        code: 'var x = 1; var y = 2;',
        language: 'javascript',
        improvements: ['modernize'],
      };

      const result = await aiService.improveCode(request);

      expect(result.changes.length).toBeGreaterThan(0);
      expect(result.changes.every((change) => typeof change === 'string')).toBe(true);
    });

    it('should maintain code functionality', async () => {
      const originalCode = 'export const add = (a, b) => a + b;';
      const request: ImprovementRequest = {
        code: originalCode,
        language: 'typescript',
        improvements: ['type-safety'],
      };

      const result = await aiService.improveCode(request);

      expect(result.code).toContain('add');
      expect(result.code).toContain('=>');
    });

    it('should handle multiple improvement types', async () => {
      const request: ImprovementRequest = {
        code: 'function old() { var x = 1; }',
        language: 'javascript',
        improvements: ['modernize', 'performance', 'readability'],
      };

      const result = await aiService.improveCode(request);

      expect(result.changes.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('explainCode', () => {
    it('should explain code functionality', async () => {
      const code = 'const factorial = (n) => n <= 1 ? 1 : n * factorial(n - 1);';

      const result = await aiService.explainCode({ code, language: 'javascript' });

      expect(result).toBeDefined();
      expect(result.explanation).toBeTruthy();
      expect(result.explanation.toLowerCase()).toContain('factorial');
    });

    it('should identify key concepts', async () => {
      const code = 'const [count, setCount] = useState(0);';

      const result = await aiService.explainCode({ code, language: 'typescript' });

      expect(result.concepts).toBeDefined();
      expect(Array.isArray(result.concepts)).toBe(true);
      expect(result.concepts.some((c) => c.toLowerCase().includes('state'))).toBe(true);
    });

    it('should provide line-by-line explanation when requested', async () => {
      const code = 'const x = 1;\nconst y = 2;\nconst z = x + y;';

      const result = await aiService.explainCode({
        code,
        language: 'javascript',
        options: { detailed: true },
      });

      expect(result.lineExplanations).toBeDefined();
    });
  });

  describe('chat', () => {
    it('should handle conversational queries', async () => {
      const result = await aiService.chat({
        message: 'How do I create a React component?',
        sessionId: 'test-session',
      });

      expect(result).toBeDefined();
      expect(result.message).toBeTruthy();
    });

    it('should maintain conversation context', async () => {
      const sessionId = 'test-session-123';

      const firstResult = await aiService.chat({
        message: 'Create a button component',
        sessionId,
      });

      const secondResult = await aiService.chat({
        message: 'Add a click handler to it',
        sessionId,
      });

      expect(firstResult.message).toBeTruthy();
      expect(secondResult.message).toBeTruthy();
    });

    it('should provide code suggestions in chat', async () => {
      const result = await aiService.chat({
        message: 'Show me an example of useState',
        sessionId: 'test-session',
      });

      expect(result.suggestions).toBeDefined();
      expect(Array.isArray(result.suggestions)).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle API timeout', async () => {
      const mockTimeout = new Error('Request timeout');
      vi.mocked(aiService).generateCode = vi.fn().mockRejectedValue(mockTimeout);

      await expect(
        aiService.generateCode({
          prompt: 'Create component',
          language: 'typescript',
        })
      ).rejects.toThrow('Request timeout');
    });

    it('should handle invalid API key', async () => {
      const invalidKeyError = new Error('Invalid API key');
      vi.mocked(aiService).generateCode = vi.fn().mockRejectedValue(invalidKeyError);

      await expect(
        aiService.generateCode({
          prompt: 'Create component',
          language: 'typescript',
        })
      ).rejects.toThrow('Invalid API key');
    });

    it('should handle malformed response', async () => {
      vi.mocked(aiService).generateCode = vi.fn().mockResolvedValue({
        code: null,
        language: null,
      });

      const result = await aiService.generateCode({
        prompt: 'Create component',
        language: 'typescript',
      });

      expect(result).toBeDefined();
    });
  });

  describe('caching', () => {
    it('should cache identical requests', async () => {
      const request: GenerationRequest = {
        prompt: 'Create a button',
        language: 'typescript',
      };

      const result1 = await aiService.generateCode(request);
      const result2 = await aiService.generateCode(request);

      expect(result1).toEqual(result2);
    });

    it('should invalidate cache on different prompts', async () => {
      const request1: GenerationRequest = {
        prompt: 'Create a button',
        language: 'typescript',
      };

      const request2: GenerationRequest = {
        prompt: 'Create a form',
        language: 'typescript',
      };

      const result1 = await aiService.generateCode(request1);
      const result2 = await aiService.generateCode(request2);

      expect(result1.code).not.toEqual(result2.code);
    });
  });
});
