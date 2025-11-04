import crypto from 'crypto';
import { BaseCacheService } from './base-cache.service';

export interface AICacheEntry {
  prompt: string;
  response: string;
  model: string;
  timestamp: number;
  tokensUsed?: number;
  contextHash?: string;
}

export interface AICacheOptions {
  includeContext?: boolean;
  model?: string;
}

/**
 * AI Response Cache Service
 * Caches AI-generated responses to reduce API calls and costs
 * Uses prompt hashing for efficient key generation
 */
export class AICacheService extends BaseCacheService {
  constructor() {
    // Cache AI responses for 1 hour by default
    super('ai', 3600);
  }

  /**
   * Generate hash from prompt for cache key
   */
  private hashPrompt(prompt: string, context?: string[]): string {
    const content = context ? `${prompt}|${context.join('|')}` : prompt;
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  /**
   * Cache AI response
   */
  async cacheResponse(
    prompt: string,
    response: string,
    model: string,
    context?: string[],
    tokensUsed?: number,
    ttl?: number
  ): Promise<void> {
    const hash = this.hashPrompt(prompt, context);
    const contextHash = context ? this.hashPrompt(context.join('|')) : undefined;

    const entry: AICacheEntry = {
      prompt,
      response,
      model,
      timestamp: Date.now(),
      tokensUsed,
      contextHash
    };

    await this.set(hash, entry, ttl);
  }

  /**
   * Get cached AI response
   */
  async getCachedResponse(
    prompt: string,
    context?: string[],
    model?: string
  ): Promise<string | null> {
    const hash = this.hashPrompt(prompt, context);
    const entry = await this.get<AICacheEntry>(hash);

    if (!entry) {
      return null;
    }

    // Verify model matches if specified
    if (model && entry.model !== model) {
      return null;
    }

    return entry.response;
  }

  /**
   * Get full cache entry with metadata
   */
  async getCachedEntry(
    prompt: string,
    context?: string[]
  ): Promise<AICacheEntry | null> {
    const hash = this.hashPrompt(prompt, context);
    return await this.get<AICacheEntry>(hash);
  }

  /**
   * Check if response is cached
   */
  async isCached(prompt: string, context?: string[]): Promise<boolean> {
    const hash = this.hashPrompt(prompt, context);
    return await this.exists(hash);
  }

  /**
   * Invalidate cache for specific model
   */
  async invalidateModel(model: string): Promise<number> {
    const keys = await this.getKeys();
    let deletedCount = 0;

    for (const key of keys) {
      const entry = await this.get<AICacheEntry>(key);
      if (entry && entry.model === model) {
        await this.delete(key);
        deletedCount++;
      }
    }

    return deletedCount;
  }

  /**
   * Invalidate old cache entries
   */
  async invalidateOlderThan(hours: number): Promise<number> {
    const cutoffTime = Date.now() - (hours * 60 * 60 * 1000);
    const keys = await this.getKeys();
    let deletedCount = 0;

    for (const key of keys) {
      const entry = await this.get<AICacheEntry>(key);
      if (entry && entry.timestamp < cutoffTime) {
        await this.delete(key);
        deletedCount++;
      }
    }

    return deletedCount;
  }

  /**
   * Get cache statistics with AI-specific metrics
   */
  async getAIStats(): Promise<{
    totalEntries: number;
    totalTokensSaved: number;
    modelBreakdown: Record<string, number>;
    avgAge: number;
  }> {
    const keys = await this.getKeys();
    let totalTokens = 0;
    const modelCounts: Record<string, number> = {};
    let totalAge = 0;
    const now = Date.now();

    for (const key of keys) {
      const entry = await this.get<AICacheEntry>(key);
      if (entry) {
        totalTokens += entry.tokensUsed || 0;
        modelCounts[entry.model] = (modelCounts[entry.model] || 0) + 1;
        totalAge += now - entry.timestamp;
      }
    }

    return {
      totalEntries: keys.length,
      totalTokensSaved: totalTokens,
      modelBreakdown: modelCounts,
      avgAge: keys.length > 0 ? totalAge / keys.length : 0
    };
  }

  /**
   * Warm cache with common prompts
   */
  async warmCache(prompts: Array<{ prompt: string; response: string; model: string }>): Promise<void> {
    for (const item of prompts) {
      await this.cacheResponse(item.prompt, item.response, item.model);
    }
  }
}

// Export singleton instance
export const aiCacheService = new AICacheService();
