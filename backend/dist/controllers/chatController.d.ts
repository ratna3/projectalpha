/**
 * Chat Controller
 *
 * Handles chat session and message operations.
 */
import { Request, Response } from 'express';
/**
 * Send a chat message
 */
export declare function sendMessage(req: Request, res: Response): Promise<void>;
/**
 * Get all chat sessions
 */
export declare function getSessions(_req: Request, res: Response): Promise<void>;
/**
 * Get a specific chat session
 */
export declare function getSession(req: Request, res: Response): Promise<void>;
/**
 * Create a new chat session
 */
export declare function createSession(req: Request, res: Response): Promise<void>;
/**
 * Update a chat session
 */
export declare function updateSession(req: Request, res: Response): Promise<void>;
/**
 * Delete a chat session
 */
export declare function deleteSession(req: Request, res: Response): Promise<void>;
//# sourceMappingURL=chatController.d.ts.map