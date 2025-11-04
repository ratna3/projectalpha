import { redisClient } from '../../config/redis';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string; // Key prefix for namespacing
}

export interface CacheStats {
  hits: number;
  misses: number;
  keys: number;
  memoryUsed: string;
}

/**
 * Base cache service with common caching operations
 * Provides foundation for specialized cache services
 */
export abstract class BaseCacheService {
  protected prefix: string;
  protected defaultTTL: number;

  constructor(prefix: string, defaultTTL: number = 3600) {
    this.prefix = prefix;
    this.defaultTTL = defaultTTL;
  }

  /**
   * Generate cache key with prefix
   */
  protected getCacheKey(key: string): string {
    return `${this.prefix}:${key}`;
  }

  /**
   * Get value from cache
   */
  async get<T>(key: string): Promise<T | null> {
    try {
      const cacheKey = this.getCacheKey(key);
      const value = await redisClient.getJson<T>(cacheKey);
      
      if (value) {
        await this.incrementHits();
      } else {
        await this.incrementMisses();
      }
      
      return value;
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Set value in cache
   */
  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    try {
      const cacheKey = this.getCacheKey(key);
      const expiresIn = ttl ?? this.defaultTTL;
      await redisClient.setJson(cacheKey, value, expiresIn);
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Delete value from cache
   */
  async delete(key: string): Promise<void> {
    try {
      const cacheKey = this.getCacheKey(key);
      await redisClient.del(cacheKey);
    } catch (error) {
      console.error(`Cache delete error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Check if key exists in cache
   */
  async exists(key: string): Promise<boolean> {
    try {
      const cacheKey = this.getCacheKey(key);
      return await redisClient.exists(cacheKey);
    } catch (error) {
      console.error(`Cache exists error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Get or set pattern - get from cache or compute and cache
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttl?: number
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, ttl);
    return value;
  }

  /**
   * Delete multiple keys by pattern
   */
  async deleteByPattern(pattern: string): Promise<number> {
    try {
      const client = redisClient.getClient();
      const fullPattern = this.getCacheKey(pattern);
      const keys = await client.keys(fullPattern);
      
      if (keys.length === 0) {
        return 0;
      }

      await client.del(...keys);
      return keys.length;
    } catch (error) {
      console.error(`Cache delete by pattern error for ${pattern}:`, error);
      throw error;
    }
  }

  /**
   * Clear all keys with this service's prefix
   */
  async clear(): Promise<number> {
    return await this.deleteByPattern('*');
  }

  /**
   * Get all keys for this service
   */
  async getKeys(): Promise<string[]> {
    try {
      const client = redisClient.getClient();
      const pattern = this.getCacheKey('*');
      const keys = await client.keys(pattern);
      
      // Remove prefix from keys
      return keys.map(key => key.replace(`${this.prefix}:`, ''));
    } catch (error) {
      console.error('Cache getKeys error:', error);
      return [];
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<CacheStats> {
    try {
      const client = redisClient.getClient();
      const keys = await this.getKeys();
      
      const hits = await this.getHits();
      const misses = await this.getMisses();
      
      // Get memory usage info
      const info = await client.info('memory');
      const memoryMatch = info.match(/used_memory_human:(.+)/);
      const memoryUsed = memoryMatch ? memoryMatch[1].trim() : 'N/A';

      return {
        hits,
        misses,
        keys: keys.length,
        memoryUsed
      };
    } catch (error) {
      console.error('Cache getStats error:', error);
      return {
        hits: 0,
        misses: 0,
        keys: 0,
        memoryUsed: 'N/A'
      };
    }
  }

  /**
   * Increment cache hits counter
   */
  private async incrementHits(): Promise<void> {
    try {
      const client = redisClient.getClient();
      await client.incr(`${this.prefix}:stats:hits`);
    } catch (error) {
      // Silent fail for stats
    }
  }

  /**
   * Increment cache misses counter
   */
  private async incrementMisses(): Promise<void> {
    try {
      const client = redisClient.getClient();
      await client.incr(`${this.prefix}:stats:misses`);
    } catch (error) {
      // Silent fail for stats
    }
  }

  /**
   * Get cache hits count
   */
  private async getHits(): Promise<number> {
    try {
      const client = redisClient.getClient();
      const hits = await client.get(`${this.prefix}:stats:hits`);
      return hits ? parseInt(hits, 10) : 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Get cache misses count
   */
  private async getMisses(): Promise<number> {
    try {
      const client = redisClient.getClient();
      const misses = await client.get(`${this.prefix}:stats:misses`);
      return misses ? parseInt(misses, 10) : 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Set TTL for existing key
   */
  async setTTL(key: string, ttl: number): Promise<void> {
    try {
      const cacheKey = this.getCacheKey(key);
      const client = redisClient.getClient();
      await client.expire(cacheKey, ttl);
    } catch (error) {
      console.error(`Cache setTTL error for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get TTL for key
   */
  async getTTL(key: string): Promise<number> {
    try {
      const cacheKey = this.getCacheKey(key);
      const client = redisClient.getClient();
      return await client.ttl(cacheKey);
    } catch (error) {
      console.error(`Cache getTTL error for key ${key}:`, error);
      return -1;
    }
  }
}
