/**
 * Context Manager
 * Manages conversation context and history for AI interactions
 */
import { ConversationContext } from '../../types/ai.types';
export declare class ContextManager {
    private readonly CONTEXT_TTL;
    private readonly MAX_MESSAGES;
    constructor();
    /**
     * Create a new conversation context
     */
    createContext(projectId: string, metadata?: Record<string, unknown>): Promise<ConversationContext>;
    /**
     * Get conversation context by ID
     */
    getContext(contextId: string): Promise<ConversationContext | null>;
    /**
     * Save conversation context
     */
    saveContext(context: ConversationContext): Promise<void>;
    /**
     * Add a message to the conversation
     */
    addMessage(contextId: string, role: 'user' | 'assistant' | 'system', content: string): Promise<ConversationContext>;
    /**
     * Update context metadata
     */
    updateMetadata(contextId: string, metadata: Record<string, unknown>): Promise<ConversationContext>;
    /**
     * Clear conversation history
     */
    clearMessages(contextId: string): Promise<ConversationContext>;
    /**
     * Delete a conversation context
     */
    deleteContext(contextId: string): Promise<void>;
    /**
     * Get all contexts for a project
     */
    getProjectContexts(_projectId: string): Promise<ConversationContext[]>;
    /**
     * Get conversation summary (last N messages)
     */
    getContextSummary(context: ConversationContext, messageCount?: number): string;
    /**
     * Calculate token count estimate (rough approximation)
     */
    estimateTokenCount(context: ConversationContext): number;
    /**
     * Trim context to fit within token limit
     */
    trimContext(contextId: string, maxTokens: number): Promise<ConversationContext>;
    /**
     * Generate a unique context ID
     */
    private generateContextId;
    /**
     * Get Redis key for a context
     */
    private getContextKey;
}
//# sourceMappingURL=context.manager.d.ts.map