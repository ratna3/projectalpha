import { faker } from '@faker-js/faker';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// ============================================
// USER TEST DATA
// ============================================

export const createMockUser = (overrides = {}) => ({
  id: faker.string.uuid(),
  email: faker.internet.email(),
  name: faker.person.fullName(),
  password: bcrypt.hashSync('password123', 10),
  createdAt: faker.date.past(),
  updatedAt: faker.date.recent(),
  ...overrides,
});

export const createMockUsers = (count: number) =>
  Array.from({ length: count }, () => createMockUser());

// ============================================
// PROJECT TEST DATA
// ============================================

export const createMockProject = (userId?: string, overrides = {}) => ({
  id: faker.string.uuid(),
  name: faker.commerce.productName(),
  description: faker.lorem.sentence(),
  status: faker.helpers.arrayElement(['draft', 'active', 'archived']),
  userId: userId || faker.string.uuid(),
  createdAt: faker.date.past(),
  updatedAt: faker.date.recent(),
  ...overrides,
});

export const createMockProjects = (count: number, userId?: string) =>
  Array.from({ length: count }, () => createMockProject(userId));

// ============================================
// FILE TEST DATA
// ============================================

export const createMockFile = (projectId?: string, overrides = {}) => ({
  id: faker.string.uuid(),
  name: faker.system.fileName(),
  path: faker.system.filePath(),
  content: faker.lorem.paragraphs(),
  language: faker.helpers.arrayElement(['typescript', 'javascript', 'python', 'html']),
  projectId: projectId || faker.string.uuid(),
  createdAt: faker.date.past(),
  updatedAt: faker.date.recent(),
  ...overrides,
});

export const createMockFiles = (count: number, projectId?: string) =>
  Array.from({ length: count }, () => createMockFile(projectId));

// ============================================
// SESSION TEST DATA
// ============================================

export const createMockSession = (userId?: string, overrides = {}) => ({
  id: faker.string.uuid(),
  userId: userId || faker.string.uuid(),
  token: faker.string.alphanumeric(64),
  expiresAt: faker.date.future(),
  createdAt: faker.date.past(),
  ...overrides,
});

// ============================================
// JWT TOKEN GENERATION
// ============================================

export const generateTestToken = (userId: string, email: string) => {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET || 'test-secret-key', {
    expiresIn: '24h',
  });
};

export const generateExpiredToken = (userId: string, email: string) => {
  return jwt.sign({ userId, email }, process.env.JWT_SECRET || 'test-secret-key', {
    expiresIn: '-1h', // Expired token
  });
};

// ============================================
// COMMENT TEST DATA
// ============================================

export const createMockComment = (projectId?: string, authorId?: string, overrides = {}) => ({
  id: faker.string.uuid(),
  projectId: projectId || faker.string.uuid(),
  fileId: faker.string.uuid(),
  lineNumber: faker.number.int({ min: 1, max: 100 }),
  content: faker.lorem.sentence(),
  authorId: authorId || faker.string.uuid(),
  parentId: null,
  resolved: false,
  mentions: [],
  createdAt: faker.date.past(),
  updatedAt: faker.date.recent(),
  ...overrides,
});

// ============================================
// SHARE TEST DATA
// ============================================

export const createMockShare = (projectId?: string, createdById?: string, overrides = {}) => ({
  id: faker.string.uuid(),
  projectId: projectId || faker.string.uuid(),
  shareToken: faker.string.alphanumeric(16),
  permission: faker.helpers.arrayElement(['view', 'comment', 'edit']),
  expiresAt: faker.date.future(),
  accessCount: faker.number.int({ min: 0, max: 100 }),
  createdById: createdById || faker.string.uuid(),
  createdAt: faker.date.past(),
  updatedAt: faker.date.recent(),
  ...overrides,
});

// ============================================
// DEPLOYMENT TEST DATA
// ============================================

export const createMockDeployment = (projectId?: string, userId?: string, overrides = {}) => ({
  id: faker.string.uuid(),
  projectId: projectId || faker.string.uuid(),
  userId: userId || faker.string.uuid(),
  provider: faker.helpers.arrayElement(['vercel', 'netlify', 'railway', 'docker']),
  status: faker.helpers.arrayElement(['pending', 'building', 'ready', 'error', 'canceled']),
  url: faker.internet.url(),
  buildTime: faker.number.int({ min: 10, max: 300 }),
  deployedAt: faker.date.recent(),
  createdAt: faker.date.past(),
  updatedAt: faker.date.recent(),
  ...overrides,
});

// ============================================
// AI GENERATION TEST DATA
// ============================================

export const createMockAIResponse = (overrides = {}) => ({
  id: faker.string.uuid(),
  prompt: faker.lorem.sentence(),
  response: faker.lorem.paragraphs(),
  model: 'gemini-1.5-pro',
  tokens: faker.number.int({ min: 100, max: 2000 }),
  status: 'success',
  createdAt: faker.date.recent(),
  ...overrides,
});

// ============================================
// CODE EXECUTION TEST DATA
// ============================================

export const createMockExecutionResult = (overrides = {}) => ({
  id: faker.string.uuid(),
  stdout: faker.lorem.lines(),
  stderr: '',
  exitCode: 0,
  executionTime: faker.number.int({ min: 10, max: 5000 }),
  memoryUsage: faker.number.int({ min: 1024, max: 1048576 }),
  status: 'completed',
  ...overrides,
});

// ============================================
// WORKFLOW TEST DATA
// ============================================

export const createMockWorkflow = (projectId?: string, userId?: string, overrides = {}) => ({
  id: faker.string.uuid(),
  projectId: projectId || faker.string.uuid(),
  userId: userId || faker.string.uuid(),
  type: faker.helpers.arrayElement(['full-stack-app', 'component', 'api']),
  status: faker.helpers.arrayElement(['pending', 'in_progress', 'completed', 'failed']),
  currentStep: 1,
  totalSteps: 6,
  createdAt: faker.date.past(),
  updatedAt: faker.date.recent(),
  ...overrides,
});

// ============================================
// DATABASE CLEANUP
// ============================================

export const cleanupTestData = async (prisma: Record<string, unknown>) => {
  // Clean up test data in reverse dependency order
  if (typeof prisma === 'object' && prisma !== null) {
    // Implementation would delete test data
    // This is a placeholder for the actual cleanup logic
  }
};

// ============================================
// WAIT UTILITIES
// ============================================

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const waitForCondition = async (
  condition: () => boolean,
  timeout = 5000,
  interval = 100
): Promise<void> => {
  const startTime = Date.now();
  while (!condition()) {
    if (Date.now() - startTime > timeout) {
      throw new Error('Timeout waiting for condition');
    }
    await wait(interval);
  }
};
