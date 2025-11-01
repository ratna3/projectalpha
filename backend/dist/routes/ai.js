"use strict";
/**
 * AI Routes
 * API routes for AI-powered code generation
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const aiController_1 = require("../controllers/aiController");
const router = (0, express_1.Router)();
// All AI routes require authentication
router.use(auth_1.authenticate);
/**
 * POST /api/ai/generate
 * Generate code based on description
 * Body: { type, description, context?, conversationId? }
 */
router.post('/generate', aiController_1.generateCode);
/**
 * POST /api/ai/chat
 * Chat with AI assistant
 * Body: { message, conversationId?, projectId? }
 */
router.post('/chat', aiController_1.chat);
/**
 * POST /api/ai/conversation
 * Create a new conversation context
 * Body: { projectId, metadata? }
 */
router.post('/conversation', aiController_1.createConversation);
/**
 * GET /api/ai/conversation/:conversationId
 * Get conversation context
 */
router.get('/conversation/:conversationId', aiController_1.getConversation);
/**
 * DELETE /api/ai/conversation/:conversationId
 * Delete conversation context
 */
router.delete('/conversation/:conversationId', aiController_1.deleteConversation);
/**
 * GET /api/ai/test
 * Test AI service connection
 */
router.get('/test', aiController_1.testConnection);
/**
 * POST /api/ai/validate
 * Validate code manually
 * Body: { code, language }
 */
router.post('/validate', aiController_1.validateCode);
exports.default = router;
//# sourceMappingURL=ai.js.map