import { http, HttpResponse } from 'msw';
import { faker } from '@faker-js/faker';

const API_URL = 'http://localhost:3000/api';

// ============================================
// MOCK DATA GENERATORS
// ============================================

export const generateMockProject = (overrides = {}) => ({
  id: faker.string.uuid(),
  name: faker.commerce.productName(),
  description: faker.lorem.sentence(),
  status: 'active',
  createdAt: faker.date.past().toISOString(),
  updatedAt: faker.date.recent().toISOString(),
  files: [],
  ...overrides,
});

export const generateMockFile = (overrides = {}) => ({
  id: faker.string.uuid(),
  name: faker.system.fileName(),
  path: faker.system.filePath(),
  content: faker.lorem.paragraphs(),
  language: 'typescript',
  createdAt: faker.date.past().toISOString(),
  updatedAt: faker.date.recent().toISOString(),
  ...overrides,
});

export const generateMockUser = (overrides = {}) => ({
  id: faker.string.uuid(),
  email: faker.internet.email(),
  name: faker.person.fullName(),
  createdAt: faker.date.past().toISOString(),
  ...overrides,
});

export const generateMockMessage = (overrides = {}) => ({
  id: faker.string.uuid(),
  role: 'assistant',
  content: faker.lorem.paragraph(),
  timestamp: faker.date.recent().toISOString(),
  ...overrides,
});

export const generateMockComment = (overrides = {}) => ({
  id: faker.string.uuid(),
  content: faker.lorem.sentence(),
  author: generateMockUser(),
  createdAt: faker.date.recent().toISOString(),
  lineNumber: faker.number.int({ min: 1, max: 100 }),
  resolved: false,
  ...overrides,
});

export const generateMockDeployment = (overrides = {}) => ({
  id: faker.string.uuid(),
  url: faker.internet.url(),
  status: 'ready',
  provider: 'vercel',
  createdAt: faker.date.recent().toISOString(),
  buildTime: faker.number.int({ min: 30, max: 180 }),
  ...overrides,
});

// ============================================
// MSW HANDLERS
// ============================================

export const handlers = [
  // ============================================
  // AUTH HANDLERS
  // ============================================
  
  http.post(`${API_URL}/auth/register`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      user: generateMockUser({ email: (body as Record<string, string>).email }),
      token: faker.string.alphanumeric(64),
    });
  }),

  http.post(`${API_URL}/auth/login`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      user: generateMockUser({ email: (body as Record<string, string>).email }),
      token: faker.string.alphanumeric(64),
    });
  }),

  http.post(`${API_URL}/auth/logout`, () => {
    return HttpResponse.json({ success: true });
  }),

  http.get(`${API_URL}/auth/me`, () => {
    return HttpResponse.json({
      user: generateMockUser(),
    });
  }),

  // ============================================
  // PROJECTS HANDLERS
  // ============================================

  http.get(`${API_URL}/projects`, () => {
    return HttpResponse.json({
      projects: Array.from({ length: 5 }, () => generateMockProject()),
      total: 5,
      page: 1,
      limit: 10,
    });
  }),

  http.get(`${API_URL}/projects/:id`, ({ params }) => {
    return HttpResponse.json({
      project: generateMockProject({ id: params.id as string }),
    });
  }),

  http.post(`${API_URL}/projects`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      project: generateMockProject({ name: (body as Record<string, string>).name }),
    }, { status: 201 });
  }),

  http.put(`${API_URL}/projects/:id`, async ({ params, request }) => {
    const body = await request.json();
    return HttpResponse.json({
      project: generateMockProject({ 
        id: params.id as string, 
        ...(body as Record<string, unknown>),
      }),
    });
  }),

  http.delete(`${API_URL}/projects/:id`, () => {
    return HttpResponse.json({ success: true });
  }),

  // ============================================
  // FILES HANDLERS
  // ============================================

  http.get(`${API_URL}/projects/:projectId/files`, () => {
    return HttpResponse.json({
      files: Array.from({ length: 3 }, () => generateMockFile()),
    });
  }),

  http.get(`${API_URL}/projects/:projectId/files/:fileId`, ({ params }) => {
    return HttpResponse.json({
      file: generateMockFile({ id: params.fileId as string }),
    });
  }),

  http.post(`${API_URL}/projects/:projectId/files`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      file: generateMockFile({ name: (body as Record<string, string>).name }),
    }, { status: 201 });
  }),

  http.put(`${API_URL}/projects/:projectId/files/:fileId`, async ({ params, request }) => {
    const body = await request.json();
    return HttpResponse.json({
      file: generateMockFile({ 
        id: params.fileId as string,
        ...(body as Record<string, unknown>),
      }),
    });
  }),

  http.delete(`${API_URL}/projects/:projectId/files/:fileId`, () => {
    return HttpResponse.json({ success: true });
  }),

  // ============================================
  // CHAT HANDLERS
  // ============================================

  http.get(`${API_URL}/chat/sessions/:sessionId/messages`, () => {
    return HttpResponse.json({
      messages: Array.from({ length: 5 }, () => generateMockMessage()),
    });
  }),

  http.post(`${API_URL}/chat/message`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      message: generateMockMessage({ 
        role: 'user', 
        content: (body as Record<string, string>).message,
      }),
      response: generateMockMessage({ role: 'assistant' }),
    });
  }),

  http.post(`${API_URL}/chat/sessions`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      session: {
        id: faker.string.uuid(),
        title: (body as Record<string, string>).title || 'New Chat',
        createdAt: new Date().toISOString(),
      },
    }, { status: 201 });
  }),

  // ============================================
  // AI CODE GENERATION HANDLERS
  // ============================================

  http.post(`${API_URL}/ai/generate`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      code: 'export const GeneratedComponent = () => <div>AI Generated</div>;',
      language: 'typescript',
      explanation: 'Generated based on: ' + (body as Record<string, string>).prompt,
      files: [
        generateMockFile({ name: 'GeneratedComponent.tsx' }),
      ],
    });
  }),

  http.post(`${API_URL}/ai/analyze`, async () => {
    return HttpResponse.json({
      issues: [],
      suggestions: ['Consider adding type annotations', 'Use React hooks'],
      quality: 0.85,
    });
  }),

  http.post(`${API_URL}/ai/improve`, async () => {
    return HttpResponse.json({
      code: 'export const ImprovedComponent = () => <div>Better code</div>;',
      changes: ['Added type safety', 'Improved naming'],
    });
  }),

  // ============================================
  // DEPLOYMENT HANDLERS
  // ============================================

  http.post(`${API_URL}/deploy`, async () => {
    return HttpResponse.json({
      deployment: generateMockDeployment({ status: 'building' }),
    }, { status: 201 });
  }),

  http.get(`${API_URL}/deploy/:id`, ({ params }) => {
    return HttpResponse.json({
      deployment: generateMockDeployment({ id: params.id as string }),
    });
  }),

  http.get(`${API_URL}/projects/:projectId/deployments`, () => {
    return HttpResponse.json({
      deployments: Array.from({ length: 3 }, () => generateMockDeployment()),
    });
  }),

  // ============================================
  // COLLABORATION HANDLERS
  // ============================================

  http.post(`${API_URL}/projects/:projectId/share`, async () => {
    return HttpResponse.json({
      share: {
        id: faker.string.uuid(),
        shareToken: faker.string.alphanumeric(16),
        permission: 'view',
        expiresAt: faker.date.future().toISOString(),
      },
    }, { status: 201 });
  }),

  http.get(`${API_URL}/projects/:projectId/comments`, () => {
    return HttpResponse.json({
      comments: Array.from({ length: 5 }, () => generateMockComment()),
    });
  }),

  http.post(`${API_URL}/projects/:projectId/comments`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      comment: generateMockComment({ content: (body as Record<string, string>).content }),
    }, { status: 201 });
  }),

  http.post(`${API_URL}/projects/:projectId/fork`, () => {
    return HttpResponse.json({
      project: generateMockProject({ name: 'Forked Project' }),
    }, { status: 201 });
  }),

  // ============================================
  // TEMPLATES HANDLERS
  // ============================================

  http.get(`${API_URL}/templates`, () => {
    return HttpResponse.json({
      templates: [
        { id: '1', name: 'React Component', category: 'components' },
        { id: '2', name: 'Express API', category: 'api' },
        { id: '3', name: 'Next.js App', category: 'fullstack' },
      ],
    });
  }),

  http.get(`${API_URL}/templates/:id`, ({ params }) => {
    return HttpResponse.json({
      template: {
        id: params.id,
        name: 'React Component',
        content: 'template content',
        variables: ['name', 'props'],
      },
    });
  }),

  // ============================================
  // HEALTH CHECK
  // ============================================

  http.get(`${API_URL}/health`, () => {
    return HttpResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  }),
];

// ============================================
// ERROR HANDLERS (for testing error states)
// ============================================

export const errorHandlers = [
  http.post(`${API_URL}/auth/login`, () => {
    return HttpResponse.json(
      { error: 'Invalid credentials' },
      { status: 401 }
    );
  }),

  http.get(`${API_URL}/projects/:id`, () => {
    return HttpResponse.json(
      { error: 'Project not found' },
      { status: 404 }
    );
  }),

  http.post(`${API_URL}/ai/generate`, () => {
    return HttpResponse.json(
      { error: 'AI service unavailable' },
      { status: 503 }
    );
  }),

  http.post(`${API_URL}/deploy`, () => {
    return HttpResponse.json(
      { error: 'Deployment failed' },
      { status: 500 }
    );
  }),
];
