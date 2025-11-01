/**
 * AI Generation Controller
 * Handles AI-powered code generation requests
 */
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
/**
 * Generate code based on user request
 */
export declare const generateCode: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Chat with AI assistant
 */
export declare const chat: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Create a new conversation context
 */
export declare const createConversation: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Get conversation context
 */
export declare const getConversation: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Delete conversation context
 */
export declare const deleteConversation: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Test AI connection
 */
export declare const testConnection: (req: AuthRequest, res: Response) => Promise<void>;
/**
 * Validate code manually
 */
export declare const validateCode: (req: AuthRequest, res: Response) => Promise<void>;
//# sourceMappingURL=aiController.d.ts.map