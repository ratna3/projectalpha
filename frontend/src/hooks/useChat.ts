/**
 * useChat Hook
 * 
 * Main hook for chat functionality. Combines store state with API calls.
 */

import { useCallback, useMemo } from 'react';
import { useChatStore } from '../store/chatStore';
import {
  sendChatMessage,
  deleteChatSession as apiDeleteSession,
} from '../services/chatApi';
import type { ChatInput, UseChatReturn, ChatSession, Message } from '../types/chat.types';

export function useChat(): UseChatReturn {
  const {
    sessions,
    currentSessionId,
    isTyping,
    error,
    setCurrentSession,
    addSession,
    deleteSession: storeDeleteSession,
    addMessage,
    updateMessage,
    setTyping,
    setError,
  } = useChatStore();

  // Get current session
  const currentSession = useMemo(
    () => sessions.find((s) => s.id === currentSessionId) || null,
    [sessions, currentSessionId]
  );

  // Send message
  const sendMessage = useCallback(
    async (input: ChatInput) => {
      try {
        setError(null);
        
        // If no session ID, create a new session
        let sessionId = input.sessionId || currentSessionId;
        
        if (!sessionId) {
          const newSession: ChatSession = {
            id: `session-${Date.now()}`,
            title: input.message.slice(0, 50) + (input.message.length > 50 ? '...' : ''),
            messages: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          addSession(newSession);
          sessionId = newSession.id;
        }

        // Create user message
        const userMessage: Message = {
          id: `msg-${Date.now()}-user`,
          sessionId: sessionId!,
          role: 'user',
          content: input.message,
          timestamp: new Date(),
          status: 'sending',
        };

        // Add user message optimistically
        addMessage(sessionId!, userMessage);

        // Update status to sent
        updateMessage(sessionId!, userMessage.id, { status: 'sent' });

        // Send to API and get response
        setTyping(true);
        const response = await sendChatMessage({
          ...input,
          sessionId: sessionId!,
        });

        setTyping(false);

        if (!response.success || !response.message) {
          throw new Error(response.error || 'Failed to get response');
        }

        // Add assistant message
        addMessage(sessionId!, response.message);
      } catch (err) {
        setTyping(false);
        const errorMessage = err instanceof Error ? err.message : 'An error occurred';
        setError(errorMessage);
        
        // Mark user message as error
        const sessionId = input.sessionId || currentSessionId;
        if (sessionId) {
          const userMessageId = `msg-${Date.now()}-user`;
          updateMessage(sessionId, userMessageId, {
            status: 'error',
            error: errorMessage,
          });
        }
      }
    },
    [
      currentSessionId,
      addSession,
      addMessage,
      updateMessage,
      setTyping,
      setError,
    ]
  );

  // Create new session
  const createSession = useCallback(
    async (title?: string): Promise<ChatSession> => {
      try {
        setError(null);
        
        // For now, create session locally
        // In production, this would call the API
        const newSession: ChatSession = {
          id: `session-${Date.now()}`,
          title: title || 'New Chat',
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        addSession(newSession);
        return newSession;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create session';
        setError(errorMessage);
        throw err;
      }
    },
    [addSession, setError]
  );

  // Delete session
  const deleteSession = useCallback(
    async (sessionId: string) => {
      try {
        setError(null);
        
        // Delete from store immediately for better UX
        storeDeleteSession(sessionId);

        // Call API in background
        await apiDeleteSession(sessionId);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to delete session';
        setError(errorMessage);
      }
    },
    [storeDeleteSession, setError]
  );

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, [setError]);

  return {
    currentSession,
    sessions,
    isTyping,
    error,
    sendMessage,
    createSession,
    deleteSession,
    setCurrentSession,
    clearError,
  };
}
