"use strict";
/**
 * Base AI Service
 * Abstract class defining the interface for AI providers
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseAIService = void 0;
class BaseAIService {
    /**
     * Validate an AI response
     */
    validateResponse(response) {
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
    sanitizePrompt(prompt) {
        return prompt.trim().replace(/\s+/g, ' ');
    }
    /**
     * Build context string from conversation history
     */
    buildContextString(context) {
        if (!context || !context.messages || context.messages.length === 0) {
            return '';
        }
        return context.messages
            .map((msg) => `${msg.role}: ${msg.content}`)
            .join('\n\n');
    }
    /**
     * Extract metadata from context
     */
    extractMetadata(context) {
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
exports.BaseAIService = BaseAIService;
//# sourceMappingURL=base.service.js.map