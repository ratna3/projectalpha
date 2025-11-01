/**
 * Base AI Service
 * Abstract class defining the interface for AI providers
 */
import { AIRequest, AIResponse, GenerationRequest, GeneratedCode, ConversationContext, IAIService } from '../../types/ai.types';
export declare abstract class BaseAIService implements IAIService {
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
    validateResponse(response: AIResponse): boolean;
    /**
     * Sanitize and format the prompt
     */
    protected sanitizePrompt(prompt: string): string;
    /**
     * Build context string from conversation history
     */
    protected buildContextString(context?: ConversationContext): string;
    /**
     * Extract metadata from context
     */
    protected extractMetadata(context?: ConversationContext): Record<string, unknown>;
}
//# sourceMappingURL=base.service.d.ts.map