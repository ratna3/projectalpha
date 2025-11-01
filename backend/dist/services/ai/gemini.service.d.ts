/**
 * Gemini AI Service
 * Implementation of AI service using Google's Gemini API
 */
import { BaseAIService } from './base.service';
import { AIRequest, AIResponse, GenerationRequest, GeneratedCode, ConversationContext, AIProvider } from '../../types/ai.types';
export declare class GeminiService extends BaseAIService {
    protected provider: AIProvider;
    protected apiKey: string;
    protected model: string;
    private genAI;
    private generativeModel;
    private responseParser;
    private promptTemplates;
    private validationEngine;
    constructor(apiKey: string, model?: string);
    /**
     * Generate a response from Gemini
     */
    generate(request: AIRequest): Promise<AIResponse>;
    /**
     * Generate code based on a structured request
     */
    generateCode(request: GenerationRequest): Promise<GeneratedCode>;
    /**
     * Chat with Gemini in a conversational manner
     */
    chat(message: string, context?: ConversationContext): Promise<AIResponse>;
    /**
     * Test the Gemini API connection
     */
    testConnection(): Promise<boolean>;
}
//# sourceMappingURL=gemini.service.d.ts.map