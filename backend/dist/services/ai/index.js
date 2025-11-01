"use strict";
/**
 * AI Service
 * Main export for AI integration services
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseAIService = exports.PromptTemplates = exports.ResponseParser = exports.ContextManager = exports.GeminiService = void 0;
exports.createAIService = createAIService;
exports.getAIService = getAIService;
exports.getContextManager = getContextManager;
const config_1 = require("../../config");
const gemini_service_1 = require("./gemini.service");
const context_manager_1 = require("./context.manager");
const ai_types_1 = require("../../types/ai.types");
/**
 * Create AI service based on configuration
 */
function createAIService() {
    const provider = config_1.config.ai.provider;
    switch (provider) {
        case ai_types_1.AIProvider.GEMINI:
            if (!config_1.config.ai.geminiApiKey) {
                throw new Error('Gemini API key is required but not configured');
            }
            return new gemini_service_1.GeminiService(config_1.config.ai.geminiApiKey, config_1.config.ai.model);
        case ai_types_1.AIProvider.OPENAI:
            // TODO: Implement OpenAI service
            throw new Error('OpenAI provider not yet implemented');
        case ai_types_1.AIProvider.CLAUDE:
            // TODO: Implement Claude service
            throw new Error('Claude provider not yet implemented');
        default:
            throw new Error(`Unsupported AI provider: ${provider}`);
    }
}
/**
 * Get AI service singleton
 */
let aiServiceInstance = null;
function getAIService() {
    if (!aiServiceInstance) {
        aiServiceInstance = createAIService();
    }
    return aiServiceInstance;
}
/**
 * Get context manager singleton
 */
let contextManagerInstance = null;
function getContextManager() {
    if (!contextManagerInstance) {
        contextManagerInstance = new context_manager_1.ContextManager();
    }
    return contextManagerInstance;
}
// Export all services and utilities
var gemini_service_2 = require("./gemini.service");
Object.defineProperty(exports, "GeminiService", { enumerable: true, get: function () { return gemini_service_2.GeminiService; } });
var context_manager_2 = require("./context.manager");
Object.defineProperty(exports, "ContextManager", { enumerable: true, get: function () { return context_manager_2.ContextManager; } });
var response_parser_1 = require("./response.parser");
Object.defineProperty(exports, "ResponseParser", { enumerable: true, get: function () { return response_parser_1.ResponseParser; } });
var prompts_1 = require("./prompts");
Object.defineProperty(exports, "PromptTemplates", { enumerable: true, get: function () { return prompts_1.PromptTemplates; } });
var base_service_1 = require("./base.service");
Object.defineProperty(exports, "BaseAIService", { enumerable: true, get: function () { return base_service_1.BaseAIService; } });
//# sourceMappingURL=index.js.map