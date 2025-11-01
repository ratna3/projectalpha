/**
 * Chat System Type Definitions
 */

export type MessageRole = 'user' | 'assistant' | 'system';
export type MessageStatus = 'sending' | 'sent' | 'error';

/**
 * Code block within a message
 */
export interface CodeBlock {
  language: string;
  code: string;
  filename?: string;
  startLine?: number;
}

/**
 * Message metadata
 */
export interface MessageMetadata {
  model?: string;
  tokens?: number;
  duration?: number;
  temperature?: number;
}

/**
 * Chat message
 */
export interface Message {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  codeBlocks?: CodeBlock[];
  parentId?: string;
  status?: MessageStatus;
  metadata?: MessageMetadata;
  error?: string;
}

/**
 * Chat session
 */
export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  userId?: string;
  metadata?: {
    totalMessages: number;
    totalTokens: number;
  };
}

/**
 * Chat input data
 */
export interface ChatInput {
  message: string;
  sessionId?: string;
  parentId?: string;
  attachments?: File[];
}

/**
 * Chat API response
 */
export interface ChatResponse {
  success: boolean;
  message?: Message;
  session?: ChatSession;
  error?: string;
}

/**
 * Chat session list response
 */
export interface ChatSessionsResponse {
  success: boolean;
  sessions: ChatSession[];
  total: number;
}

/**
 * Chat store state
 */
export interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  isTyping: boolean;
  error: string | null;
  
  // Actions
  setCurrentSession: (sessionId: string | null) => void;
  addSession: (session: ChatSession) => void;
  updateSession: (sessionId: string, updates: Partial<ChatSession>) => void;
  deleteSession: (sessionId: string) => void;
  addMessage: (sessionId: string, message: Message) => void;
  updateMessage: (sessionId: string, messageId: string, updates: Partial<Message>) => void;
  setTyping: (isTyping: boolean) => void;
  setError: (error: string | null) => void;
  clearSessions: () => void;
  loadFromStorage: () => void;
  saveToStorage: () => void;
}

/**
 * Chat hook return type
 */
export interface UseChatReturn {
  currentSession: ChatSession | null;
  sessions: ChatSession[];
  isTyping: boolean;
  error: string | null;
  sendMessage: (input: ChatInput) => Promise<void>;
  createSession: (title?: string) => Promise<ChatSession>;
  deleteSession: (sessionId: string) => Promise<void>;
  setCurrentSession: (sessionId: string | null) => void;
  clearError: () => void;
}
