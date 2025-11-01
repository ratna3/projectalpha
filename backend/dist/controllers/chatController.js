"use strict";
/**
 * Chat Controller
 *
 * Handles chat session and message operations.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMessage = sendMessage;
exports.getSessions = getSessions;
exports.getSession = getSession;
exports.createSession = createSession;
exports.updateSession = updateSession;
exports.deleteSession = deleteSession;
const client_1 = require("@prisma/client");
const ai_1 = require("../services/ai");
const prisma = new client_1.PrismaClient();
const aiService = (0, ai_1.getAIService)();
/**
 * Send a chat message
 */
async function sendMessage(req, res) {
    try {
        const { sessionId, message } = req.body;
        if (!message || typeof message !== 'string') {
            res.status(400).json({ error: 'Message is required' });
            return;
        }
        // Get or create session
        let session;
        if (sessionId) {
            session = await prisma.chatSession.findUnique({
                where: { id: sessionId },
                include: { messages: true },
            });
            if (!session) {
                res.status(404).json({ error: 'Session not found' });
                return;
            }
        }
        else {
            // Create new session
            session = await prisma.chatSession.create({
                data: {
                    title: message.slice(0, 50) + (message.length > 50 ? '...' : ''),
                },
                include: { messages: true },
            });
        }
        // Save user message
        const userMessage = await prisma.chatMessage.create({
            data: {
                sessionId: session.id,
                role: 'user',
                content: message,
                status: 'sent',
            },
        });
        // Build conversation history for AI context
        const messages = session.messages.map((msg) => ({
            role: msg.role,
            content: msg.content,
            timestamp: msg.createdAt,
        }));
        // Add current user message
        messages.push({
            role: 'user',
            content: message,
            timestamp: new Date(),
        });
        // Build conversation context
        const context = {
            id: session.id,
            projectId: session.id, // Using session ID as project ID for now
            messages,
            metadata: {},
        };
        // Generate AI response
        const aiResponse = await aiService.chat(message, context);
        // Save assistant message
        const assistantMessage = await prisma.chatMessage.create({
            data: {
                sessionId: session.id,
                role: 'assistant',
                content: aiResponse.content,
                status: 'sent',
                metadata: {
                    model: aiResponse.model,
                    tokens: aiResponse.usage?.totalTokens || 0,
                },
            },
        });
        res.status(200).json({
            sessionId: session.id,
            userMessage: {
                id: userMessage.id,
                role: userMessage.role,
                content: userMessage.content,
                status: userMessage.status,
                createdAt: userMessage.createdAt,
            },
            assistantMessage: {
                id: assistantMessage.id,
                role: assistantMessage.role,
                content: assistantMessage.content,
                status: assistantMessage.status,
                metadata: assistantMessage.metadata,
                createdAt: assistantMessage.createdAt,
            },
        });
    }
    catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to send message',
        });
    }
}
/**
 * Get all chat sessions
 */
async function getSessions(_req, res) {
    try {
        const sessions = await prisma.chatSession.findMany({
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });
        res.status(200).json({ sessions });
    }
    catch (error) {
        console.error('Error fetching sessions:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to fetch sessions',
        });
    }
}
/**
 * Get a specific chat session
 */
async function getSession(req, res) {
    try {
        const { id } = req.params;
        const session = await prisma.chatSession.findUnique({
            where: { id },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' },
                },
            },
        });
        if (!session) {
            res.status(404).json({ error: 'Session not found' });
            return;
        }
        res.status(200).json({ session });
    }
    catch (error) {
        console.error('Error fetching session:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to fetch session',
        });
    }
}
/**
 * Create a new chat session
 */
async function createSession(req, res) {
    try {
        const { title } = req.body;
        const session = await prisma.chatSession.create({
            data: {
                title: title || 'New Chat',
            },
            include: {
                messages: true,
            },
        });
        res.status(201).json({ session });
    }
    catch (error) {
        console.error('Error creating session:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to create session',
        });
    }
}
/**
 * Update a chat session
 */
async function updateSession(req, res) {
    try {
        const { id } = req.params;
        const { title } = req.body;
        const session = await prisma.chatSession.update({
            where: { id },
            data: { title },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' },
                },
            },
        });
        res.status(200).json({ session });
    }
    catch (error) {
        console.error('Error updating session:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to update session',
        });
    }
}
/**
 * Delete a chat session
 */
async function deleteSession(req, res) {
    try {
        const { id } = req.params;
        await prisma.chatSession.delete({
            where: { id },
        });
        res.status(204).send();
    }
    catch (error) {
        console.error('Error deleting session:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to delete session',
        });
    }
}
//# sourceMappingURL=chatController.js.map