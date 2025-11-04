import { describe, it, expect, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { render, setupUser } from '@tests/helpers/test-utils';
import ChatInterface from '@/components/Chat/ChatInterface';
import { handlers } from '@tests/helpers/mock-api';
import { setupServer } from 'msw/node';

const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('ChatInterface', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render chat interface', () => {
      render(<ChatInterface sessionId="test-session" />);

      expect(screen.getByPlaceholderText(/type a message/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
    });

    it('should display chat messages', () => {
      render(<ChatInterface sessionId="test-session" />);

      expect(screen.getByText(/hello/i)).toBeInTheDocument();
    });

    it('should show loading state while fetching messages', async () => {
      render(<ChatInterface sessionId="test-session" />);

      expect(screen.getByText(/loading/i)).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });
    });

    it('should display user and AI messages differently', () => {
      render(<ChatInterface sessionId="test-session" />);

      const userMessages = screen.getAllByTestId('user-message');
      const aiMessages = screen.getAllByTestId('ai-message');

      expect(userMessages.length).toBeGreaterThan(0);
      expect(aiMessages.length).toBeGreaterThan(0);
    });
  });

  describe('User Interaction', () => {
    it('should send message on button click', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const input = screen.getByPlaceholderText(/type a message/i);
      const sendButton = screen.getByRole('button', { name: /send/i });

      await user.type(input, 'Create a button component');
      await user.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText(/Create a button component/i)).toBeInTheDocument();
      });
    });

    it('should send message on Enter key', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const input = screen.getByPlaceholderText(/type a message/i);

      await user.type(input, 'Create a form{Enter}');

      await waitFor(() => {
        expect(screen.getByText(/Create a form/i)).toBeInTheDocument();
      });
    });

    it('should not send empty messages', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const sendButton = screen.getByRole('button', { name: /send/i });

      await user.click(sendButton);

      expect(sendButton).toBeDisabled();
    });

    it('should clear input after sending', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const input = screen.getByPlaceholderText(/type a message/i) as HTMLInputElement;

      await user.type(input, 'Test message');
      await user.click(screen.getByRole('button', { name: /send/i }));

      await waitFor(() => {
        expect(input.value).toBe('');
      });
    });

    it('should disable send button while sending', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const input = screen.getByPlaceholderText(/type a message/i);
      const sendButton = screen.getByRole('button', { name: /send/i });

      await user.type(input, 'Test message');
      await user.click(sendButton);

      expect(sendButton).toBeDisabled();

      await waitFor(() => {
        expect(sendButton).not.toBeDisabled();
      });
    });
  });

  describe('Markdown Rendering', () => {
    it('should render markdown in messages', async () => {
      render(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      });
    });

    it('should render code blocks with syntax highlighting', async () => {
      render(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        const codeBlock = screen.getByRole('code');
        expect(codeBlock).toBeInTheDocument();
        expect(codeBlock).toHaveClass('language-typescript');
      });
    });

    it('should render inline code', async () => {
      render(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        expect(screen.getByText(/useState/i).tagName).toBe('CODE');
      });
    });

    it('should render links', async () => {
      render(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        const link = screen.getByRole('link');
        expect(link).toHaveAttribute('href');
        expect(link).toHaveAttribute('target', '_blank');
      });
    });
  });

  describe('Typing Indicator', () => {
    it('should show typing indicator while AI is responding', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const input = screen.getByPlaceholderText(/type a message/i);
      await user.type(input, 'Test{Enter}');

      expect(screen.getByTestId('typing-indicator')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.queryByTestId('typing-indicator')).not.toBeInTheDocument();
      });
    });

    it('should display animated dots in typing indicator', () => {
      render(<ChatInterface sessionId="test-session" isTyping={true} />);

      const indicator = screen.getByTestId('typing-indicator');
      expect(indicator).toHaveTextContent('...');
    });
  });

  describe('Auto-scroll', () => {
    it('should scroll to bottom on new message', async () => {
      const scrollIntoViewMock = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoViewMock;

      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const input = screen.getByPlaceholderText(/type a message/i);
      await user.type(input, 'Test message{Enter}');

      await waitFor(() => {
        expect(scrollIntoViewMock).toHaveBeenCalled();
      });
    });

    it('should not auto-scroll if user is viewing history', async () => {
      const scrollIntoViewMock = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoViewMock;

      render(<ChatInterface sessionId="test-session" />);

      // Simulate user scrolling up
      const chatContainer = screen.getByTestId('chat-messages');
      chatContainer.scrollTop = 0;

      await waitFor(() => {
        expect(scrollIntoViewMock).not.toHaveBeenCalled();
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error message on API failure', async () => {
      server.use(
        http.post('/api/chat/message', () => {
          return HttpResponse.json({ error: 'Service unavailable' }, { status: 503 });
        })
      );

      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      await user.type(screen.getByPlaceholderText(/type a message/i), 'Test{Enter}');

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/error/i);
      });
    });

    it('should allow retry after error', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      // Trigger error
      await user.type(screen.getByPlaceholderText(/type a message/i), 'Test{Enter}');

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /retry/i }));

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      });
    });
  });

  describe('Session Management', () => {
    it('should create new session on mount if none exists', async () => {
      render(<ChatInterface />);

      await waitFor(() => {
        expect(screen.getByTestId('session-id')).toHaveTextContent(/^[a-f0-9-]+$/);
      });
    });

    it('should load existing session messages', async () => {
      render(<ChatInterface sessionId="existing-session" />);

      await waitFor(() => {
        const messages = screen.getAllByTestId(/message/);
        expect(messages.length).toBeGreaterThan(0);
      });
    });

    it('should persist messages to session', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      await user.type(screen.getByPlaceholderText(/type a message/i), 'Persist me{Enter}');

      await waitFor(() => {
        expect(localStorage.getItem('chat-session-test-session')).toBeTruthy();
      });
    });
  });

  describe('Code Action Buttons', () => {
    it('should show copy button for code blocks', async () => {
      render(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /copy code/i })).toBeInTheDocument();
      });
    });

    it('should copy code to clipboard', async () => {
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" />);

      const copyButton = await screen.findByRole('button', { name: /copy code/i });
      await user.click(copyButton);

      expect(navigator.clipboard.writeText).toHaveBeenCalled();
      expect(screen.getByText(/copied/i)).toBeInTheDocument();
    });

    it('should insert code into editor', async () => {
      const onInsertCode = vi.fn();
      const user = setupUser();
      render(<ChatInterface sessionId="test-session" onInsertCode={onInsertCode} />);

      const insertButton = await screen.findByRole('button', { name: /insert/i });
      await user.click(insertButton);

      expect(onInsertCode).toHaveBeenCalled();
    });
  });
});

import { vi, beforeAll, afterAll } from 'vitest';
import { http, HttpResponse } from 'msw';
