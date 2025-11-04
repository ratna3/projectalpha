import { redisClient } from '../../config/redis';
import { aiCacheService } from './ai-cache.service';
import { sessionCacheService } from './session-cache.service';
import { snippetCacheService } from './snippet-cache.service';
import { templateCacheService } from './template-cache.service';

export interface InvalidationRule {
  pattern: string;
  ttl?: number;
  maxAge?: number;
  condition?: (key: string, value: unknown) => boolean;
}

export interface InvalidationResult {
  deletedKeys: number;
  errors: string[];
  duration: number;
}

export enum InvalidationStrategy {
  TIME_BASED = 'time-based',
  PATTERN_BASED = 'pattern-based',
  SIZE_BASED = 'size-based',
  MANUAL = 'manual'
}

/**
 * Cache Invalidation Service
 * Manages cache invalidation strategies across all cache types
 */
export class CacheInvalidationService {
  private readonly services = {
    ai: aiCacheService,
    session: sessionCacheService,
    snippet: snippetCacheService,
    template: templateCacheService
  };

  /**
   * Invalidate cache by pattern across all services
   */
  async invalidateByPattern(pattern: string): Promise<InvalidationResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let totalDeleted = 0;

    try {
      const client = redisClient.getClient();
      const keys = await client.keys(pattern);
      
      if (keys.length > 0) {
        await client.del(...keys);
        totalDeleted = keys.length;
      }
    } catch (error) {
      errors.push(`Pattern invalidation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
      deletedKeys: totalDeleted,
      errors,
      duration: Date.now() - startTime
    };
  }

  /**
   * Invalidate cache by TTL strategy
   */
  async invalidateByTTL(
    serviceType: keyof typeof this.services,
    olderThanHours: number
  ): Promise<InvalidationResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let deletedKeys = 0;

    try {
      const service = this.services[serviceType];
      
      switch (serviceType) {
        case 'ai':
          deletedKeys = await aiCacheService.invalidateOlderThan(olderThanHours);
          break;
        case 'session':
          deletedKeys = await sessionCacheService.cleanupSessions(olderThanHours);
          break;
        case 'snippet':
          deletedKeys = await snippetCacheService.cleanupOldSnippets(olderThanHours / 24);
          break;
        case 'template':
          deletedKeys = await templateCacheService.invalidateOldTemplates(olderThanHours);
          break;
      }
    } catch (error) {
      errors.push(`TTL invalidation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
      deletedKeys,
      errors,
      duration: Date.now() - startTime
    };
  }

  /**
   * Invalidate all caches
   */
  async invalidateAll(): Promise<InvalidationResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let totalDeleted = 0;

    for (const [name, service] of Object.entries(this.services)) {
      try {
        const deleted = await service.clear();
        totalDeleted += deleted;
      } catch (error) {
        errors.push(`Failed to clear ${name} cache: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return {
      deletedKeys: totalDeleted,
      errors,
      duration: Date.now() - startTime
    };
  }

  /**
   * Invalidate specific service cache
   */
  async invalidateService(serviceType: keyof typeof this.services): Promise<InvalidationResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let deletedKeys = 0;

    try {
      const service = this.services[serviceType];
      deletedKeys = await service.clear();
    } catch (error) {
      errors.push(`Service invalidation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
      deletedKeys,
      errors,
      duration: Date.now() - startTime
    };
  }

  /**
   * Invalidate by custom rule
   */
  async invalidateByRule(rule: InvalidationRule): Promise<InvalidationResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let deletedKeys = 0;

    try {
      const client = redisClient.getClient();
      const keys = await client.keys(rule.pattern);
      const now = Date.now();

      for (const key of keys) {
        let shouldDelete = false;

        // Check max age
        if (rule.maxAge) {
          const ttl = await client.ttl(key);
          if (ttl > 0 && ttl < rule.maxAge) {
            shouldDelete = true;
          }
        }

        // Check custom condition
        if (rule.condition && !shouldDelete) {
          const value = await client.get(key);
          if (value) {
            try {
              const parsed = JSON.parse(value);
              shouldDelete = rule.condition(key, parsed);
            } catch {
              // If JSON parse fails, pass raw value
              shouldDelete = rule.condition(key, value);
            }
          }
        }

        if (shouldDelete) {
          await client.del(key);
          deletedKeys++;
        }
      }
    } catch (error) {
      errors.push(`Rule-based invalidation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
      deletedKeys,
      errors,
      duration: Date.now() - startTime
    };
  }

  /**
   * Invalidate by size (LRU-like strategy)
   */
  async invalidateBySize(maxKeys: number): Promise<InvalidationResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let deletedKeys = 0;

    try {
      const client = redisClient.getClient();
      const allKeys = await client.keys('*');

      if (allKeys.length > maxKeys) {
        // Sort keys by TTL (keys with lowest TTL deleted first)
        const keysWithTTL: Array<{ key: string; ttl: number }> = [];
        
        for (const key of allKeys) {
          const ttl = await client.ttl(key);
          keysWithTTL.push({ key, ttl });
        }

        // Sort by TTL (ascending)
        keysWithTTL.sort((a, b) => a.ttl - b.ttl);

        // Delete excess keys
        const toDelete = keysWithTTL.slice(0, allKeys.length - maxKeys);
        
        for (const { key } of toDelete) {
          await client.del(key);
          deletedKeys++;
        }
      }
    } catch (error) {
      errors.push(`Size-based invalidation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return {
      deletedKeys,
      errors,
      duration: Date.now() - startTime
    };
  }

  /**
   * Schedule automatic invalidation
   */
  scheduleInvalidation(
    strategy: InvalidationStrategy,
    intervalMinutes: number,
    options?: {
      serviceType?: keyof typeof this.services;
      olderThanHours?: number;
      pattern?: string;
      maxKeys?: number;
    }
  ): NodeJS.Timeout {
    const interval = intervalMinutes * 60 * 1000;

    return setInterval(async () => {
      try {
        switch (strategy) {
          case InvalidationStrategy.TIME_BASED:
            if (options?.serviceType && options?.olderThanHours) {
              await this.invalidateByTTL(options.serviceType, options.olderThanHours);
            }
            break;

          case InvalidationStrategy.PATTERN_BASED:
            if (options?.pattern) {
              await this.invalidateByPattern(options.pattern);
            }
            break;

          case InvalidationStrategy.SIZE_BASED:
            if (options?.maxKeys) {
              await this.invalidateBySize(options.maxKeys);
            }
            break;

          default:
            console.warn(`Unknown invalidation strategy: ${strategy}`);
        }
      } catch (error) {
        console.error('Scheduled invalidation failed:', error);
      }
    }, interval);
  }

  /**
   * Get invalidation recommendations
   */
  async getRecommendations(): Promise<{
    strategy: InvalidationStrategy;
    reason: string;
    action: string;
  }[]> {
    const recommendations: Array<{
      strategy: InvalidationStrategy;
      reason: string;
      action: string;
    }> = [];

    try {
      const client = redisClient.getClient();
      const info = await client.info('memory');
      
      // Check memory usage
      const memoryMatch = info.match(/used_memory:(\d+)/);
      const usedMemory = memoryMatch ? parseInt(memoryMatch[1], 10) : 0;
      const maxMemoryMatch = info.match(/maxmemory:(\d+)/);
      const maxMemory = maxMemoryMatch ? parseInt(maxMemoryMatch[1], 10) : 0;

      if (maxMemory > 0 && usedMemory > maxMemory * 0.8) {
        recommendations.push({
          strategy: InvalidationStrategy.SIZE_BASED,
          reason: 'Memory usage above 80%',
          action: 'Consider invalidating old or unused cache entries'
        });
      }

      // Check AI cache
      const aiStats = await aiCacheService.getAIStats();
      if (aiStats.avgAge > 24 * 60 * 60 * 1000) {
        recommendations.push({
          strategy: InvalidationStrategy.TIME_BASED,
          reason: 'AI cache entries older than 24 hours',
          action: 'Invalidate old AI responses to ensure freshness'
        });
      }

      // Check session cache
      const sessionStats = await sessionCacheService.getSessionStats();
      if (sessionStats.totalSessions > sessionStats.activeSessions * 2) {
        recommendations.push({
          strategy: InvalidationStrategy.TIME_BASED,
          reason: 'Many inactive sessions detected',
          action: 'Clean up expired sessions'
        });
      }

    } catch (error) {
      console.error('Failed to get recommendations:', error);
    }

    return recommendations;
  }

  /**
   * Get invalidation statistics
   */
  async getInvalidationStats(): Promise<{
    totalKeys: number;
    serviceBreakdown: Record<string, number>;
    memoryUsage: string;
    recommendations: number;
  }> {
    try {
      const client = redisClient.getClient();
      const allKeys = await client.keys('*');
      
      const serviceBreakdown: Record<string, number> = {
        ai: 0,
        session: 0,
        snippet: 0,
        template: 0,
        other: 0
      };

      for (const key of allKeys) {
        if (key.startsWith('ai:')) serviceBreakdown.ai++;
        else if (key.startsWith('session:')) serviceBreakdown.session++;
        else if (key.startsWith('snippet:')) serviceBreakdown.snippet++;
        else if (key.startsWith('template:')) serviceBreakdown.template++;
        else serviceBreakdown.other++;
      }

      const info = await client.info('memory');
      const memoryMatch = info.match(/used_memory_human:(.+)/);
      const memoryUsage = memoryMatch ? memoryMatch[1].trim() : 'N/A';

      const recommendations = await this.getRecommendations();

      return {
        totalKeys: allKeys.length,
        serviceBreakdown,
        memoryUsage,
        recommendations: recommendations.length
      };
    } catch (error) {
      console.error('Failed to get invalidation stats:', error);
      return {
        totalKeys: 0,
        serviceBreakdown: {},
        memoryUsage: 'N/A',
        recommendations: 0
      };
    }
  }
}

// Export singleton instance
export const cacheInvalidationService = new CacheInvalidationService();
