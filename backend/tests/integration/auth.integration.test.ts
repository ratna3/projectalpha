import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '@/index';
import { prismaMock } from '@tests/setup';
import { createMockUser } from '@tests/helpers/test-data';
import bcrypt from 'bcrypt';

describe('Auth Integration Tests', () => {
  beforeAll(async () => {
    // Setup test database
  });

  afterAll(async () => {
    // Cleanup test database
  });

  beforeEach(() => {
    // Clear mock data before each test
    vi.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const newUser = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'SecurePass123!',
      };

      const mockCreatedUser = createMockUser({
        email: newUser.email,
        name: newUser.name,
      });

      prismaMock.user.create.mockResolvedValue(mockCreatedUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send(newUser)
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe(newUser.email);
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('should reject duplicate email', async () => {
      const existingEmail = 'existing@example.com';

      prismaMock.user.findUnique.mockResolvedValue(
        createMockUser({ email: existingEmail })
      );

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: existingEmail,
          name: 'Another User',
          password: 'Password123!',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('already exists');
    });

    it('should validate email format', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          name: 'Test User',
          password: 'Password123!',
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('valid email');
    });

    it('should enforce password requirements', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          name: 'Test User',
          password: 'weak', // Too short
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('password');
    });

    it('should require all fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          // Missing name and password
        })
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should hash password before storage', async () => {
      const plainPassword = 'SecurePass123!';
      let storedPassword = '';

      prismaMock.user.create.mockImplementation(async (data) => {
        storedPassword = (data as { data: { password: string } }).data.password;
        return createMockUser({ password: storedPassword });
      });

      await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          name: 'Test User',
          password: plainPassword,
        })
        .expect(201);

      expect(storedPassword).not.toBe(plainPassword);
      expect(storedPassword).toMatch(/^\$2[aby]\$\d+\$/); // Bcrypt hash pattern
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const password = 'Password123!';
      const hashedPassword = await bcrypt.hash(password, 10);

      const mockUser = createMockUser({
        email: 'test@example.com',
        password: hashedPassword,
      });

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: password,
        })
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('token');
      expect(response.body.user.email).toBe('test@example.com');
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('should reject invalid email', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Password123!',
        })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid credentials');
    });

    it('should reject invalid password', async () => {
      const correctPassword = 'CorrectPass123!';
      const hashedPassword = await bcrypt.hash(correctPassword, 10);

      const mockUser = createMockUser({
        email: 'test@example.com',
        password: hashedPassword,
      });

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword123!',
        })
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('Invalid credentials');
    });

    it('should create session on successful login', async () => {
      const password = 'Password123!';
      const hashedPassword = await bcrypt.hash(password, 10);

      const mockUser = createMockUser({
        email: 'test@example.com',
        password: hashedPassword,
      });

      prismaMock.user.findUnique.mockResolvedValue(mockUser);
      prismaMock.session.create.mockResolvedValue({
        id: 'session-123',
        userId: mockUser.id,
        token: 'jwt-token',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdAt: new Date(),
      });

      await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: password,
        })
        .expect(200);

      expect(prismaMock.session.create).toHaveBeenCalled();
    });

    it('should return valid JWT token', async () => {
      const password = 'Password123!';
      const hashedPassword = await bcrypt.hash(password, 10);

      const mockUser = createMockUser({
        email: 'test@example.com',
        password: hashedPassword,
      });

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: password,
        })
        .expect(200);

      const token = response.body.token;
      expect(token).toBeTruthy();
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout authenticated user', async () => {
      const mockUser = createMockUser();
      const token = 'valid-jwt-token';

      prismaMock.session.delete.mockResolvedValue({
        id: 'session-123',
        userId: mockUser.id,
        token,
        expiresAt: new Date(),
        createdAt: new Date(),
      });

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(prismaMock.session.delete).toHaveBeenCalled();
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });

    it('should invalidate session in database', async () => {
      const token = 'valid-jwt-token';

      prismaMock.session.delete.mockResolvedValue({
        id: 'session-123',
        userId: 'user-123',
        token,
        expiresAt: new Date(),
        createdAt: new Date(),
      });

      await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(prismaMock.session.delete).toHaveBeenCalledWith({
        where: { token },
      });
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user', async () => {
      const mockUser = createMockUser();
      const token = 'valid-jwt-token';

      prismaMock.session.findUnique.mockResolvedValue({
        id: 'session-123',
        userId: mockUser.id,
        token,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdAt: new Date(),
      });

      prismaMock.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toHaveProperty('user');
      expect(response.body.user.id).toBe(mockUser.id);
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('should require authentication', async () => {
      const response = await request(app).get('/api/auth/me').expect(401);

      expect(response.body).toHaveProperty('error');
    });

    it('should reject expired token', async () => {
      const expiredToken = 'expired-jwt-token';

      prismaMock.session.findUnique.mockResolvedValue({
        id: 'session-123',
        userId: 'user-123',
        token: expiredToken,
        expiresAt: new Date(Date.now() - 1000), // Expired 1 second ago
        createdAt: new Date(),
      });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('expired');
    });

    it('should reject invalid token', async () => {
      prismaMock.session.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Session Management', () => {
    it('should cleanup expired sessions', async () => {
      const now = new Date();
      prismaMock.session.deleteMany.mockResolvedValue({ count: 5 });

      // This would typically be called by a cron job
      await request(app)
        .post('/api/auth/cleanup-sessions')
        .set('Authorization', 'Bearer admin-token')
        .expect(200);

      expect(prismaMock.session.deleteMany).toHaveBeenCalledWith({
        where: {
          expiresAt: {
            lt: expect.any(Date),
          },
        },
      });
    });

    it('should prevent concurrent sessions if configured', async () => {
      const mockUser = createMockUser();
      const password = 'Password123!';
      const hashedPassword = await bcrypt.hash(password, 10);

      prismaMock.user.findUnique.mockResolvedValue({
        ...mockUser,
        password: hashedPassword,
      });

      // First login
      await request(app)
        .post('/api/auth/login')
        .send({ email: mockUser.email, password })
        .expect(200);

      // Second login should invalidate first session
      await request(app)
        .post('/api/auth/login')
        .send({ email: mockUser.email, password })
        .expect(200);

      expect(prismaMock.session.deleteMany).toHaveBeenCalled();
    });
  });
});

import { vi } from 'vitest';
