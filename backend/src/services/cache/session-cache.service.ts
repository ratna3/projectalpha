import { BaseCacheService } from './base-cache.service';

export interface SessionData {
  userId: string;
  email: string;
  username?: string;
  createdAt: number;
  lastActivity: number;
  ipAddress?: string;
  userAgent?: string;
  permissions?: string[];
}

export interface SessionOptions {
  ttl?: number;
  sliding?: boolean; // Extend TTL on each access
}

/**
 * Session Cache Service
 * Manages user sessions with automatic TTL extension
 */
export class SessionCacheService extends BaseCacheService {
  private readonly slidingExpiration: boolean = true;
  private readonly sessionTTL: number = 86400; // 24 hours

  constructor() {
    super('session', 86400); // 24 hour default TTL
  }

  /**
   * Create new session
   */
  async createSession(
    sessionId: string,
    data: Omit<SessionData, 'createdAt' | 'lastActivity'>,
    options?: SessionOptions
  ): Promise<void> {
    const sessionData: SessionData = {
      ...data,
      createdAt: Date.now(),
      lastActivity: Date.now()
    };

    const ttl = options?.ttl || this.sessionTTL;
    await this.set(sessionId, sessionData, ttl);
  }

  /**
   * Get session data
   */
  async getSession(sessionId: string): Promise<SessionData | null> {
    const session = await this.get<SessionData>(sessionId);

    if (!session) {
      return null;
    }

    // Update last activity and extend TTL if sliding expiration is enabled
    if (this.slidingExpiration) {
      session.lastActivity = Date.now();
      await this.set(sessionId, session, this.sessionTTL);
    }

    return session;
  }

  /**
   * Update session data
   */
  async updateSession(
    sessionId: string,
    data: Partial<SessionData>
  ): Promise<void> {
    const session = await this.get<SessionData>(sessionId);
    
    if (!session) {
      throw new Error('Session not found');
    }

    const updated: SessionData = {
      ...session,
      ...data,
      lastActivity: Date.now()
    };

    await this.set(sessionId, updated, this.sessionTTL);
  }

  /**
   * Delete session (logout)
   */
  async deleteSession(sessionId: string): Promise<void> {
    await this.delete(sessionId);
  }

  /**
   * Get all sessions for a user
   */
  async getUserSessions(userId: string): Promise<Array<{ sessionId: string; data: SessionData }>> {
    const keys = await this.getKeys();
    const sessions: Array<{ sessionId: string; data: SessionData }> = [];

    for (const key of keys) {
      const session = await this.get<SessionData>(key);
      if (session && session.userId === userId) {
        sessions.push({ sessionId: key, data: session });
      }
    }

    return sessions;
  }

  /**
   * Delete all sessions for a user
   */
  async deleteUserSessions(userId: string): Promise<number> {
    const sessions = await this.getUserSessions(userId);
    
    for (const { sessionId } of sessions) {
      await this.delete(sessionId);
    }

    return sessions.length;
  }

  /**
   * Extend session TTL
   */
  async extendSession(sessionId: string, additionalSeconds: number): Promise<void> {
    const currentTTL = await this.getTTL(sessionId);
    
    if (currentTTL > 0) {
      await this.setTTL(sessionId, currentTTL + additionalSeconds);
    }
  }

  /**
   * Check if session is valid and not expired
   */
  async isSessionValid(sessionId: string): Promise<boolean> {
    return await this.exists(sessionId);
  }

  /**
   * Get session statistics
   */
  async getSessionStats(): Promise<{
    totalSessions: number;
    activeSessions: number;
    uniqueUsers: number;
    avgSessionAge: number;
  }> {
    const keys = await this.getKeys();
    const now = Date.now();
    const userIds = new Set<string>();
    let totalAge = 0;
    let activeSessions = 0;

    for (const key of keys) {
      const session = await this.get<SessionData>(key);
      if (session) {
        userIds.add(session.userId);
        totalAge += now - session.createdAt;
        
        // Active if used in last 30 minutes
        if (now - session.lastActivity < 30 * 60 * 1000) {
          activeSessions++;
        }
      }
    }

    return {
      totalSessions: keys.length,
      activeSessions,
      uniqueUsers: userIds.size,
      avgSessionAge: keys.length > 0 ? totalAge / keys.length : 0
    };
  }

  /**
   * Clean up expired or old sessions
   */
  async cleanupSessions(olderThanHours: number = 24): Promise<number> {
    const cutoffTime = Date.now() - (olderThanHours * 60 * 60 * 1000);
    const keys = await this.getKeys();
    let deletedCount = 0;

    for (const key of keys) {
      const session = await this.get<SessionData>(key);
      if (session && session.lastActivity < cutoffTime) {
        await this.delete(key);
        deletedCount++;
      }
    }

    return deletedCount;
  }

  /**
   * Validate session and return user data
   */
  async validateAndGetUser(sessionId: string): Promise<Pick<SessionData, 'userId' | 'email' | 'username' | 'permissions'> | null> {
    const session = await this.getSession(sessionId);
    
    if (!session) {
      return null;
    }

    return {
      userId: session.userId,
      email: session.email,
      username: session.username,
      permissions: session.permissions
    };
  }
}

// Export singleton instance
export const sessionCacheService = new SessionCacheService();
