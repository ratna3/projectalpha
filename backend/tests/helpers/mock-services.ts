import { vi } from 'vitest';
import type { Gemini15ProService } from '@/services/ai/gemini.service';
import type { TemplateManager } from '@/services/templates/template.manager';
import type { CodeValidator } from '@/services/validation/code.validator';

// ============================================
// AI SERVICE MOCKS
// ============================================

export const createMockAIService = (): Partial<Gemini15ProService> => ({
  generateCode: vi.fn().mockResolvedValue({
    code: 'export const HelloWorld = () => <div>Hello</div>;',
    language: 'typescript',
    explanation: 'Created a simple React component',
  }),
  
  analyzeCode: vi.fn().mockResolvedValue({
    issues: [],
    suggestions: ['Consider adding PropTypes'],
    quality: 0.85,
  }),
  
  improvecode: vi.fn().mockResolvedValue({
    code: 'export const ImprovedComponent = () => <div>Better Hello</div>;',
    changes: ['Added better naming', 'Improved structure'],
  }),
  
  explainCode: vi.fn().mockResolvedValue({
    explanation: 'This is a React functional component that displays "Hello"',
    concepts: ['React', 'JSX', 'Functional Components'],
  }),
  
  chat: vi.fn().mockResolvedValue({
    message: 'I can help you with that!',
    suggestions: ['Create a new component', 'Add state management'],
  }),
});

// ============================================
// TEMPLATE SERVICE MOCKS
// ============================================

export const createMockTemplateManager = (): Partial<TemplateManager> => ({
  getTemplate: vi.fn().mockResolvedValue({
    name: 'react-component',
    content: '{{name}} component template',
    variables: ['name', 'props'],
  }),
  
  renderTemplate: vi.fn().mockResolvedValue({
    content: 'export const MyComponent = () => <div>Test</div>;',
    files: [{ path: 'MyComponent.tsx', content: 'component code' }],
  }),
  
  listTemplates: vi.fn().mockResolvedValue([
    { id: '1', name: 'react-component', category: 'components' },
    { id: '2', name: 'express-api', category: 'api' },
  ]),
  
  validateTemplate: vi.fn().mockResolvedValue({
    valid: true,
    errors: [],
  }),
});

// ============================================
// VALIDATION SERVICE MOCKS
// ============================================

export const createMockCodeValidator = (): Partial<CodeValidator> => ({
  validateSyntax: vi.fn().mockResolvedValue({
    valid: true,
    errors: [],
    warnings: [],
  }),
  
  validateTypeScript: vi.fn().mockResolvedValue({
    valid: true,
    diagnostics: [],
  }),
  
  validateDependencies: vi.fn().mockResolvedValue({
    valid: true,
    missing: [],
    outdated: [],
  }),
  
  runLinter: vi.fn().mockResolvedValue({
    errors: [],
    warnings: [],
    fixable: 0,
  }),
});

// ============================================
// DOCKER SERVICE MOCKS
// ============================================

export const createMockDockerService = () => ({
  buildImage: vi.fn().mockResolvedValue({
    imageId: 'sha256:abc123',
    buildTime: 45000,
    size: 256000000,
  }),
  
  runContainer: vi.fn().mockResolvedValue({
    containerId: 'container_abc123',
    status: 'running',
    ports: { 3000: 3000 },
  }),
  
  stopContainer: vi.fn().mockResolvedValue({
    success: true,
    stoppedAt: new Date(),
  }),
  
  getContainerLogs: vi.fn().mockResolvedValue({
    stdout: 'Application started successfully\nListening on port 3000',
    stderr: '',
  }),
  
  removeContainer: vi.fn().mockResolvedValue({
    success: true,
  }),
});

// ============================================
// VERCEL DEPLOYMENT MOCKS
// ============================================

export const createMockVercelService = () => ({
  deploy: vi.fn().mockResolvedValue({
    deploymentId: 'dpl_abc123',
    url: 'https://my-app-abc123.vercel.app',
    status: 'READY',
    readyState: 'READY',
  }),
  
  getDeploymentStatus: vi.fn().mockResolvedValue({
    status: 'READY',
    url: 'https://my-app-abc123.vercel.app',
    buildTime: 62000,
  }),
  
  cancelDeployment: vi.fn().mockResolvedValue({
    success: true,
    canceledAt: new Date(),
  }),
  
  listDeployments: vi.fn().mockResolvedValue([
    {
      uid: 'dpl_1',
      url: 'https://my-app-1.vercel.app',
      state: 'READY',
      createdAt: Date.now() - 3600000,
    },
    {
      uid: 'dpl_2',
      url: 'https://my-app-2.vercel.app',
      state: 'READY',
      createdAt: Date.now() - 7200000,
    },
  ]),
});

// ============================================
// GITHUB SERVICE MOCKS
// ============================================

export const createMockGitHubService = () => ({
  createRepository: vi.fn().mockResolvedValue({
    id: 123456,
    name: 'my-repo',
    fullName: 'user/my-repo',
    url: 'https://github.com/user/my-repo',
  }),
  
  pushCode: vi.fn().mockResolvedValue({
    commitSha: 'abc123def456',
    branch: 'main',
    message: 'Initial commit',
  }),
  
  createPullRequest: vi.fn().mockResolvedValue({
    number: 1,
    url: 'https://github.com/user/my-repo/pull/1',
    title: 'Feature: New component',
  }),
  
  getRepository: vi.fn().mockResolvedValue({
    id: 123456,
    name: 'my-repo',
    private: false,
    defaultBranch: 'main',
  }),
});

// ============================================
// WEBSOCKET MOCKS
// ============================================

export const createMockWebSocket = () => {
  const listeners: Record<string, Function[]> = {};
  
  return {
    on: vi.fn((event: string, callback: Function) => {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(callback);
    }),
    
    emit: vi.fn((event: string, ...args: unknown[]) => {
      if (listeners[event]) {
        listeners[event].forEach((cb) => cb(...args));
      }
    }),
    
    send: vi.fn((data: unknown) => {
      if (listeners['message']) {
        listeners['message'].forEach((cb) => cb(data));
      }
    }),
    
    close: vi.fn(() => {
      if (listeners['close']) {
        listeners['close'].forEach((cb) => cb());
      }
    }),
    
    disconnect: vi.fn(),
    
    _trigger: (event: string, ...args: unknown[]) => {
      if (listeners[event]) {
        listeners[event].forEach((cb) => cb(...args));
      }
    },
  };
};

// ============================================
// EMAIL SERVICE MOCKS
// ============================================

export const createMockEmailService = () => ({
  sendEmail: vi.fn().mockResolvedValue({
    messageId: 'msg_abc123',
    status: 'sent',
  }),
  
  sendVerificationEmail: vi.fn().mockResolvedValue({
    messageId: 'msg_verify_123',
    status: 'sent',
  }),
  
  sendPasswordResetEmail: vi.fn().mockResolvedValue({
    messageId: 'msg_reset_123',
    status: 'sent',
  }),
  
  sendInvitationEmail: vi.fn().mockResolvedValue({
    messageId: 'msg_invite_123',
    status: 'sent',
  }),
});

// ============================================
// CACHE SERVICE MOCKS
// ============================================

export const createMockCacheService = () => ({
  get: vi.fn().mockResolvedValue(null),
  set: vi.fn().mockResolvedValue(true),
  del: vi.fn().mockResolvedValue(1),
  exists: vi.fn().mockResolvedValue(false),
  expire: vi.fn().mockResolvedValue(true),
  ttl: vi.fn().mockResolvedValue(-1),
  keys: vi.fn().mockResolvedValue([]),
  flushdb: vi.fn().mockResolvedValue('OK'),
  
  // AI-specific cache methods
  getCachedGeneration: vi.fn().mockResolvedValue(null),
  setCachedGeneration: vi.fn().mockResolvedValue(true),
  invalidateCache: vi.fn().mockResolvedValue(true),
  getCacheStats: vi.fn().mockResolvedValue({
    hits: 10,
    misses: 5,
    hitRate: 0.67,
  }),
});

// ============================================
// QUEUE SERVICE MOCKS
// ============================================

export const createMockQueueService = () => ({
  addJob: vi.fn().mockResolvedValue({
    id: 'job_123',
    status: 'queued',
  }),
  
  getJob: vi.fn().mockResolvedValue({
    id: 'job_123',
    status: 'completed',
    result: { success: true },
  }),
  
  removeJob: vi.fn().mockResolvedValue(true),
  
  getQueueStatus: vi.fn().mockResolvedValue({
    waiting: 5,
    active: 2,
    completed: 100,
    failed: 3,
  }),
});
