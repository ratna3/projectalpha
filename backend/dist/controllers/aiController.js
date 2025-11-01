"use strict";
/**
 * AI Generation Controller
 * Handles AI-powered code generation requests
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateCode = exports.testConnection = exports.deleteConversation = exports.getConversation = exports.createConversation = exports.chat = exports.generateCode = void 0;
const ai_1 = require("../services/ai");
const ai_types_1 = require("../types/ai.types");
const validation_1 = require("../services/validation");
/**
 * Generate code based on user request
 */
const generateCode = async (req, res) => {
    try {
        const { type, description, context, conversationId } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        if (!type || !description) {
            res.status(400).json({ error: 'Type and description are required' });
            return;
        }
        // Validate generation type
        if (!Object.values(ai_types_1.GenerationType).includes(type)) {
            res.status(400).json({ error: 'Invalid generation type' });
            return;
        }
        const aiService = (0, ai_1.getAIService)();
        // Generate code
        const result = await aiService.generateCode({
            type,
            description,
            context,
            conversationId,
        });
        res.json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        console.error('Code generation error:', error);
        res.status(500).json({
            error: 'Failed to generate code',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.generateCode = generateCode;
/**
 * Chat with AI assistant
 */
const chat = async (req, res) => {
    try {
        const { message, conversationId, projectId } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        if (!message) {
            res.status(400).json({ error: 'Message is required' });
            return;
        }
        const aiService = (0, ai_1.getAIService)();
        const contextManager = (0, ai_1.getContextManager)();
        // Get or create conversation context
        let context;
        if (conversationId) {
            context = await contextManager.getContext(conversationId);
            if (!context) {
                res.status(404).json({ error: 'Conversation not found' });
                return;
            }
        }
        else if (projectId) {
            context = await contextManager.createContext(projectId);
        }
        // Add user message to context
        if (context) {
            await contextManager.addMessage(context.id, 'user', message);
        }
        // Get AI response
        const response = await aiService.chat(message, context);
        // Add AI response to context
        if (context) {
            await contextManager.addMessage(context.id, 'assistant', response.content);
        }
        res.json({
            success: true,
            data: {
                message: response.content,
                conversationId: context?.id,
                usage: response.usage,
            },
        });
    }
    catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({
            error: 'Chat failed',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.chat = chat;
/**
 * Create a new conversation context
 */
const createConversation = async (req, res) => {
    try {
        const { projectId, metadata } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        if (!projectId) {
            res.status(400).json({ error: 'Project ID is required' });
            return;
        }
        const contextManager = (0, ai_1.getContextManager)();
        const context = await contextManager.createContext(projectId, metadata);
        res.status(201).json({
            success: true,
            data: context,
        });
    }
    catch (error) {
        console.error('Create conversation error:', error);
        res.status(500).json({
            error: 'Failed to create conversation',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.createConversation = createConversation;
/**
 * Get conversation context
 */
const getConversation = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const contextManager = (0, ai_1.getContextManager)();
        const context = await contextManager.getContext(conversationId);
        if (!context) {
            res.status(404).json({ error: 'Conversation not found' });
            return;
        }
        res.json({
            success: true,
            data: context,
        });
    }
    catch (error) {
        console.error('Get conversation error:', error);
        res.status(500).json({
            error: 'Failed to get conversation',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.getConversation = getConversation;
/**
 * Delete conversation context
 */
const deleteConversation = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const contextManager = (0, ai_1.getContextManager)();
        await contextManager.deleteContext(conversationId);
        res.json({
            success: true,
            message: 'Conversation deleted successfully',
        });
    }
    catch (error) {
        console.error('Delete conversation error:', error);
        res.status(500).json({
            error: 'Failed to delete conversation',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.deleteConversation = deleteConversation;
/**
 * Test AI connection
 */
const testConnection = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const aiService = (0, ai_1.getAIService)();
        // Test basic generation
        const response = await aiService.generate({
            prompt: 'Say "Hello! AI service is working!" if you can read this.',
        });
        res.json({
            success: true,
            data: {
                connected: true,
                provider: response.provider,
                model: response.model,
                message: response.content,
            },
        });
    }
    catch (error) {
        console.error('AI connection test failed:', error);
        res.status(500).json({
            error: 'AI connection test failed',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.testConnection = testConnection;
/**
 * Validate code manually
 */
const validateCode = async (req, res) => {
    try {
        const { code, language } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        if (!code || !language) {
            res.status(400).json({ error: 'Code and language are required' });
            return;
        }
        const validationEngine = new validation_1.ValidationEngine();
        const result = await validationEngine.quickValidate(code, language);
        res.json({
            success: true,
            data: result,
        });
    }
    catch (error) {
        console.error('Code validation error:', error);
        res.status(500).json({
            error: 'Code validation failed',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.validateCode = validateCode;
//# sourceMappingURL=aiController.js.map