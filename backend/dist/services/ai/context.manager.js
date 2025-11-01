"use strict";
/**
 * Context Manager
 * Manages conversation context and history for AI interactions
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContextManager = void 0;
const redis_1 = require("../../config/redis");
class ContextManager {
    constructor() {
        this.CONTEXT_TTL = 3600 * 24; // 24 hours
        this.MAX_MESSAGES = 50; // Maximum messages to keep in context
        // Constructor body
    }
    /**
     * Create a new conversation context
     */
    async createContext(projectId, metadata) {
        const context = {
            id: this.generateContextId(),
            projectId,
            messages: [],
            metadata: metadata || {},
        };
        await this.saveContext(context);
        return context;
    }
    /**
     * Get conversation context by ID
     */
    async getContext(contextId) {
        try {
            const key = this.getContextKey(contextId);
            const data = await redis_1.redisClient.getJson(key);
            if (!data) {
                return null;
            }
            // Convert timestamp strings back to Date objects
            data.messages = data.messages.map((msg) => ({
                ...msg,
                timestamp: new Date(msg.timestamp),
            }));
            return data;
        }
        catch (error) {
            console.error('Error getting context:', error);
            return null;
        }
    }
    /**
     * Save conversation context
     */
    async saveContext(context) {
        try {
            const key = this.getContextKey(context.id);
            await redis_1.redisClient.setJson(key, context, this.CONTEXT_TTL);
        }
        catch (error) {
            console.error('Error saving context:', error);
            throw new Error('Failed to save conversation context');
        }
    }
    /**
     * Add a message to the conversation
     */
    async addMessage(contextId, role, content) {
        const context = await this.getContext(contextId);
        if (!context) {
            throw new Error(`Context not found: ${contextId}`);
        }
        const message = {
            role,
            content,
            timestamp: new Date(),
        };
        context.messages.push(message);
        // Limit message history
        if (context.messages.length > this.MAX_MESSAGES) {
            context.messages = context.messages.slice(-this.MAX_MESSAGES);
        }
        await this.saveContext(context);
        return context;
    }
    /**
     * Update context metadata
     */
    async updateMetadata(contextId, metadata) {
        const context = await this.getContext(contextId);
        if (!context) {
            throw new Error(`Context not found: ${contextId}`);
        }
        context.metadata = {
            ...context.metadata,
            ...metadata,
        };
        await this.saveContext(context);
        return context;
    }
    /**
     * Clear conversation history
     */
    async clearMessages(contextId) {
        const context = await this.getContext(contextId);
        if (!context) {
            throw new Error(`Context not found: ${contextId}`);
        }
        context.messages = [];
        await this.saveContext(context);
        return context;
    }
    /**
     * Delete a conversation context
     */
    async deleteContext(contextId) {
        try {
            const key = this.getContextKey(contextId);
            await redis_1.redisClient.del(key);
        }
        catch (error) {
            console.error('Error deleting context:', error);
            throw new Error('Failed to delete conversation context');
        }
    }
    /**
     * Get all contexts for a project
     */
    async getProjectContexts(_projectId) {
        // This is a simplified implementation
        // In production, you might want to maintain a separate index
        try {
            // For now, we'll just return empty array
            // You could implement a Redis SCAN or maintain a separate set
            console.warn('getProjectContexts not fully implemented');
            return [];
        }
        catch (error) {
            console.error('Error getting project contexts:', error);
            return [];
        }
    }
    /**
     * Get conversation summary (last N messages)
     */
    getContextSummary(context, messageCount = 10) {
        const recentMessages = context.messages.slice(-messageCount);
        return recentMessages
            .map((msg) => `${msg.role}: ${msg.content}`)
            .join('\n\n');
    }
    /**
     * Calculate token count estimate (rough approximation)
     */
    estimateTokenCount(context) {
        const text = context.messages.map((msg) => msg.content).join(' ');
        // Rough estimate: 1 token ≈ 4 characters
        return Math.ceil(text.length / 4);
    }
    /**
     * Trim context to fit within token limit
     */
    async trimContext(contextId, maxTokens) {
        const context = await this.getContext(contextId);
        if (!context) {
            throw new Error(`Context not found: ${contextId}`);
        }
        let tokenCount = this.estimateTokenCount(context);
        while (tokenCount > maxTokens && context.messages.length > 1) {
            // Remove oldest non-system messages
            const systemMessages = context.messages.filter((msg) => msg.role === 'system');
            const otherMessages = context.messages.filter((msg) => msg.role !== 'system');
            if (otherMessages.length > 0) {
                otherMessages.shift(); // Remove oldest
                context.messages = [...systemMessages, ...otherMessages];
                tokenCount = this.estimateTokenCount(context);
            }
            else {
                break;
            }
        }
        await this.saveContext(context);
        return context;
    }
    /**
     * Generate a unique context ID
     */
    generateContextId() {
        return `ctx_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
    }
    /**
     * Get Redis key for a context
     */
    getContextKey(contextId) {
        return `ai:context:${contextId}`;
    }
}
exports.ContextManager = ContextManager;
//# sourceMappingURL=context.manager.js.map