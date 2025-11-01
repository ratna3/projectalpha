/**
 * AI Generation Controller
 * Handles AI-powered code generation requests
 */

import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getAIService, getContextManager } from '../services/ai';
import { GenerationType } from '../types/ai.types';
import { ValidationEngine } from '../services/validation';

/**
 * Generate code based on user request
 */
export const generateCode = async (req: AuthRequest, res: Response): Promise<void> => {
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
    if (!Object.values(GenerationType).includes(type)) {
      res.status(400).json({ error: 'Invalid generation type' });
      return;
    }

    const aiService = getAIService();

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
  } catch (error) {
    console.error('Code generation error:', error);
    res.status(500).json({
      error: 'Failed to generate code',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Chat with AI assistant
 */
export const chat = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const aiService = getAIService();
    const contextManager = getContextManager();

    // Get or create conversation context
    let context;
    if (conversationId) {
      context = await contextManager.getContext(conversationId);
      if (!context) {
        res.status(404).json({ error: 'Conversation not found' });
        return;
      }
    } else if (projectId) {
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
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      error: 'Chat failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Create a new conversation context
 */
export const createConversation = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const contextManager = getContextManager();
    const context = await contextManager.createContext(projectId, metadata);

    res.status(201).json({
      success: true,
      data: context,
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({
      error: 'Failed to create conversation',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get conversation context
 */
export const getConversation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const contextManager = getContextManager();
    const context = await contextManager.getContext(conversationId);

    if (!context) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    res.json({
      success: true,
      data: context,
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({
      error: 'Failed to get conversation',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Delete conversation context
 */
export const deleteConversation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { conversationId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const contextManager = getContextManager();
    await contextManager.deleteContext(conversationId);

    res.json({
      success: true,
      message: 'Conversation deleted successfully',
    });
  } catch (error) {
    console.error('Delete conversation error:', error);
    res.status(500).json({
      error: 'Failed to delete conversation',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Test AI connection
 */
export const testConnection = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const aiService = getAIService();
    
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
  } catch (error) {
    console.error('AI connection test failed:', error);
    res.status(500).json({
      error: 'AI connection test failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Validate code manually
 */
export const validateCode = async (req: AuthRequest, res: Response): Promise<void> => {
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

    const validationEngine = new ValidationEngine();
    const result = await validationEngine.quickValidate(code, language);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Code validation error:', error);
    res.status(500).json({
      error: 'Code validation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
