/**
 * Chat Routes
 * 
 * API routes for chat operations.
 */

import { Router } from 'express';
import {
  sendMessage,
  getSessions,
  getSession,
  createSession,
  updateSession,
  deleteSession,
} from '../controllers/chatController';

const router = Router();

// Chat messages
router.post('/message', sendMessage);

// Chat sessions
router.get('/sessions', getSessions);
router.post('/sessions', createSession);
router.get('/sessions/:id', getSession);
router.put('/sessions/:id', updateSession);
router.delete('/sessions/:id', deleteSession);

export default router;
