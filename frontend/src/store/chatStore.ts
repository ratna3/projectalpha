/**
 * Chat Store
 * 
 * Global state management for chat sessions using Zustand.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ChatState, ChatSession, Message } from '../types/chat.types';

const STORAGE_KEY = 'minimeai-chat-store';

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      sessions: [],
      currentSessionId: null,
      isTyping: false,
      error: null,

      setCurrentSession: (sessionId) => {
        set({ currentSessionId: sessionId });
      },

      addSession: (session) => {
        set((state) => ({
          sessions: [session, ...state.sessions],
          currentSessionId: session.id,
        }));
        get().saveToStorage();
      },

      updateSession: (sessionId, updates) => {
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === sessionId
              ? { ...session, ...updates, updatedAt: new Date() }
              : session
          ),
        }));
        get().saveToStorage();
      },

      deleteSession: (sessionId) => {
        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== sessionId),
          currentSessionId:
            state.currentSessionId === sessionId ? null : state.currentSessionId,
        }));
        get().saveToStorage();
      },

      addMessage: (sessionId, message) => {
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === sessionId
              ? {
                  ...session,
                  messages: [...session.messages, message],
                  updatedAt: new Date(),
                }
              : session
          ),
        }));
        get().saveToStorage();
      },

      updateMessage: (sessionId, messageId, updates) => {
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === sessionId
              ? {
                  ...session,
                  messages: session.messages.map((msg) =>
                    msg.id === messageId ? { ...msg, ...updates } : msg
                  ),
                  updatedAt: new Date(),
                }
              : session
          ),
        }));
        get().saveToStorage();
      },

      setTyping: (isTyping) => {
        set({ isTyping });
      },

      setError: (error) => {
        set({ error });
      },

      clearSessions: () => {
        set({ sessions: [], currentSessionId: null });
        get().saveToStorage();
      },

      loadFromStorage: () => {
        // Persistence middleware handles this automatically
      },

      saveToStorage: () => {
        // Persistence middleware handles this automatically
      },
    }),
    {
      name: STORAGE_KEY,
      // Convert Date objects to strings for storage
      partialize: (state) => ({
        sessions: state.sessions.map((session) => ({
          ...session,
          createdAt: session.createdAt.toISOString(),
          updatedAt: session.updatedAt.toISOString(),
          messages: session.messages.map((msg) => ({
            ...msg,
            timestamp: msg.timestamp.toISOString(),
          })),
        })),
        currentSessionId: state.currentSessionId,
      }),
      // Convert strings back to Date objects when loading
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.sessions = state.sessions.map((session) => ({
            ...(session as unknown as ChatSession),
            createdAt: new Date((session as unknown as { createdAt: string }).createdAt),
            updatedAt: new Date((session as unknown as { updatedAt: string }).updatedAt),
            messages: (session as unknown as { messages: Array<unknown> }).messages.map((msg) => ({
              ...(msg as Message),
              timestamp: new Date((msg as { timestamp: string }).timestamp),
            })),
          }));
        }
      },
    }
  )
);
