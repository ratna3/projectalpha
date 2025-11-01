/**
 * AI Service
 * Main export for AI integration services
 */

import { config } from '../../config';
import { GeminiService } from './gemini.service';
import { ContextManager } from './context.manager';
import { ResponseParser } from './response.parser';
import { PromptTemplates } from './prompts';
import { AIProvider, IAIService } from '../../types/ai.types';

/**
 * Create AI service based on configuration
 */
export function createAIService(): IAIService {
  const provider = config.ai.provider as AIProvider;

  switch (provider) {
    case AIProvider.GEMINI:
      if (!config.ai.geminiApiKey) {
        throw new Error('Gemini API key is required but not configured');
      }
      return new GeminiService(config.ai.geminiApiKey, config.ai.model);

    case AIProvider.OPENAI:
      // TODO: Implement OpenAI service
      throw new Error('OpenAI provider not yet implemented');

    case AIProvider.CLAUDE:
      // TODO: Implement Claude service
      throw new Error('Claude provider not yet implemented');

    default:
      throw new Error(`Unsupported AI provider: ${provider}`);
  }
}

/**
 * Get AI service singleton
 */
let aiServiceInstance: IAIService | null = null;

export function getAIService(): IAIService {
  if (!aiServiceInstance) {
    aiServiceInstance = createAIService();
  }
  return aiServiceInstance;
}

/**
 * Get context manager singleton
 */
let contextManagerInstance: ContextManager | null = null;

export function getContextManager(): ContextManager {
  if (!contextManagerInstance) {
    contextManagerInstance = new ContextManager();
  }
  return contextManagerInstance;
}

// Export all services and utilities
export { GeminiService } from './gemini.service';
export { ContextManager } from './context.manager';
export { ResponseParser } from './response.parser';
export { PromptTemplates } from './prompts';
export { BaseAIService } from './base.service';
