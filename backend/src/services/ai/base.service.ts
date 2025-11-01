/**
 * Base AI Service
 * Abstract class defining the interface for AI providers
 */

import {
  AIRequest,
  AIResponse,
  GenerationRequest,
  GeneratedCode,
  ConversationContext,
  IAIService,
  AIMessage,
} from '../../types/ai.types';

export abstract class BaseAIService implements IAIService {
  protected abstract provider: string;
  protected abstract apiKey: string;
  protected abstract model: string;

  /**
   * Generate a response from the AI provider
   */
  abstract generate(request: AIRequest): Promise<AIResponse>;

  /**
   * Generate code based on a structured request
   */
  abstract generateCode(request: GenerationRequest): Promise<GeneratedCode>;

  /**
   * Chat with the AI in a conversational manner
   */
  abstract chat(message: string, context?: ConversationContext): Promise<AIResponse>;

  /**
   * Validate an AI response
   */
  validateResponse(response: AIResponse): boolean {
    if (!response || !response.content) {
      return false;
    }
    if (typeof response.content !== 'string' || response.content.trim().length === 0) {
      return false;
    }
    return true;
  }

  /**
   * Sanitize and format the prompt
   */
  protected sanitizePrompt(prompt: string): string {
    return prompt.trim().replace(/\s+/g, ' ');
  }

  /**
   * Build context string from conversation history
   */
  protected buildContextString(context?: ConversationContext): string {
    if (!context || !context.messages || context.messages.length === 0) {
      return '';
    }

    return context.messages
      .map((msg: { role: string; content: string }) => `${msg.role}: ${msg.content}`)
      .join('\n\n');
  }

  /**
   * Extract metadata from context
   */
  protected extractMetadata(context?: ConversationContext): Record<string, unknown> {
    if (!context || !context.metadata) {
      return {};
    }

    return {
      techStack: context.metadata.techStack || [],
      projectStructure: context.metadata.projectStructure || {},
      generatedFiles: context.metadata.generatedFiles || [],
    };
  }
}
