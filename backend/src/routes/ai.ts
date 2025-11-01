/**
 * AI Routes
 * API routes for AI-powered code generation
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  generateCode,
  chat,
  createConversation,
  getConversation,
  deleteConversation,
  testConnection,
  validateCode,
} from '../controllers/aiController';

const router = Router();

// All AI routes require authentication
router.use(authenticate);

/**
 * POST /api/ai/generate
 * Generate code based on description
 * Body: { type, description, context?, conversationId? }
 */
router.post('/generate', generateCode);

/**
 * POST /api/ai/chat
 * Chat with AI assistant
 * Body: { message, conversationId?, projectId? }
 */
router.post('/chat', chat);

/**
 * POST /api/ai/conversation
 * Create a new conversation context
 * Body: { projectId, metadata? }
 */
router.post('/conversation', createConversation);

/**
 * GET /api/ai/conversation/:conversationId
 * Get conversation context
 */
router.get('/conversation/:conversationId', getConversation);

/**
 * DELETE /api/ai/conversation/:conversationId
 * Delete conversation context
 */
router.delete('/conversation/:conversationId', deleteConversation);

/**
 * GET /api/ai/test
 * Test AI service connection
 */
router.get('/test', testConnection);

/**
 * POST /api/ai/validate
 * Validate code manually
 * Body: { code, language }
 */
router.post('/validate', validateCode);

export default router;
