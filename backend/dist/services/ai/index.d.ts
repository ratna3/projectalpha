/**
 * AI Service
 * Main export for AI integration services
 */
import { ContextManager } from './context.manager';
import { IAIService } from '../../types/ai.types';
/**
 * Create AI service based on configuration
 */
export declare function createAIService(): IAIService;
export declare function getAIService(): IAIService;
export declare function getContextManager(): ContextManager;
export { GeminiService } from './gemini.service';
export { ContextManager } from './context.manager';
export { ResponseParser } from './response.parser';
export { PromptTemplates } from './prompts';
export { BaseAIService } from './base.service';
//# sourceMappingURL=index.d.ts.map