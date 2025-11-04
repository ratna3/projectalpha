import crypto from 'crypto';
import { BaseCacheService } from './base-cache.service';

export interface CodeSnippet {
  code: string;
  language: string;
  framework?: string;
  dependencies?: string[];
  metadata?: Record<string, any>;
  generatedAt: number;
  projectId?: string;
  userId?: string;
}

export interface SnippetSearchOptions {
  language?: string;
  framework?: string;
  projectId?: string;
  userId?: string;
}

/**
 * Code Snippet Cache Service
 * Caches generated code snippets for reuse
 */
export class SnippetCacheService extends BaseCacheService {
  constructor() {
    // Cache snippets for 7 days by default
    super('snippet', 604800);
  }

  /**
   * Generate hash from code content
   */
  private hashCode(code: string, language: string): string {
    return crypto
      .createHash('sha256')
      .update(`${language}:${code}`)
      .digest('hex')
      .substring(0, 16);
  }

  /**
   * Cache code snippet
   */
  async cacheSnippet(
    code: string,
    language: string,
    options?: {
      framework?: string;
      dependencies?: string[];
      metadata?: Record<string, any>;
      projectId?: string;
      userId?: string;
      ttl?: number;
    }
  ): Promise<string> {
    const hash = this.hashCode(code, language);

    const snippet: CodeSnippet = {
      code,
      language,
      framework: options?.framework,
      dependencies: options?.dependencies,
      metadata: options?.metadata,
      generatedAt: Date.now(),
      projectId: options?.projectId,
      userId: options?.userId
    };

    await this.set(hash, snippet, options?.ttl);
    return hash;
  }

  /**
   * Get cached snippet by hash
   */
  async getSnippet(hash: string): Promise<CodeSnippet | null> {
    return await this.get<CodeSnippet>(hash);
  }

  /**
   * Find snippet by code content
   */
  async findSnippet(code: string, language: string): Promise<CodeSnippet | null> {
    const hash = this.hashCode(code, language);
    return await this.getSnippet(hash);
  }

  /**
   * Search snippets by criteria
   */
  async searchSnippets(options: SnippetSearchOptions): Promise<Array<{ hash: string; snippet: CodeSnippet }>> {
    const keys = await this.getKeys();
    const results: Array<{ hash: string; snippet: CodeSnippet }> = [];

    for (const key of keys) {
      const snippet = await this.get<CodeSnippet>(key);
      
      if (!snippet) continue;

      // Filter by criteria
      if (options.language && snippet.language !== options.language) continue;
      if (options.framework && snippet.framework !== options.framework) continue;
      if (options.projectId && snippet.projectId !== options.projectId) continue;
      if (options.userId && snippet.userId !== options.userId) continue;

      results.push({ hash: key, snippet });
    }

    return results;
  }

  /**
   * Get all snippets for a project
   */
  async getProjectSnippets(projectId: string): Promise<Array<{ hash: string; snippet: CodeSnippet }>> {
    return await this.searchSnippets({ projectId });
  }

  /**
   * Get all snippets for a user
   */
  async getUserSnippets(userId: string): Promise<Array<{ hash: string; snippet: CodeSnippet }>> {
    return await this.searchSnippets({ userId });
  }

  /**
   * Delete snippets for a project
   */
  async deleteProjectSnippets(projectId: string): Promise<number> {
    const snippets = await this.getProjectSnippets(projectId);
    
    for (const { hash } of snippets) {
      await this.delete(hash);
    }

    return snippets.length;
  }

  /**
   * Delete snippets for a user
   */
  async deleteUserSnippets(userId: string): Promise<number> {
    const snippets = await this.getUserSnippets(userId);
    
    for (const { hash } of snippets) {
      await this.delete(hash);
    }

    return snippets.length;
  }

  /**
   * Get snippet statistics
   */
  async getSnippetStats(): Promise<{
    totalSnippets: number;
    languageBreakdown: Record<string, number>;
    frameworkBreakdown: Record<string, number>;
    avgSnippetSize: number;
  }> {
    const keys = await this.getKeys();
    const languageCounts: Record<string, number> = {};
    const frameworkCounts: Record<string, number> = {};
    let totalSize = 0;

    for (const key of keys) {
      const snippet = await this.get<CodeSnippet>(key);
      
      if (snippet) {
        languageCounts[snippet.language] = (languageCounts[snippet.language] || 0) + 1;
        
        if (snippet.framework) {
          frameworkCounts[snippet.framework] = (frameworkCounts[snippet.framework] || 0) + 1;
        }
        
        totalSize += snippet.code.length;
      }
    }

    return {
      totalSnippets: keys.length,
      languageBreakdown: languageCounts,
      frameworkBreakdown: frameworkCounts,
      avgSnippetSize: keys.length > 0 ? totalSize / keys.length : 0
    };
  }

  /**
   * Clean up old snippets
   */
  async cleanupOldSnippets(olderThanDays: number = 30): Promise<number> {
    const cutoffTime = Date.now() - (olderThanDays * 24 * 60 * 60 * 1000);
    const keys = await this.getKeys();
    let deletedCount = 0;

    for (const key of keys) {
      const snippet = await this.get<CodeSnippet>(key);
      if (snippet && snippet.generatedAt < cutoffTime) {
        await this.delete(key);
        deletedCount++;
      }
    }

    return deletedCount;
  }

  /**
   * Update snippet metadata
   */
  async updateSnippetMetadata(
    hash: string,
    metadata: Record<string, any>
  ): Promise<void> {
    const snippet = await this.getSnippet(hash);
    
    if (!snippet) {
      throw new Error('Snippet not found');
    }

    snippet.metadata = {
      ...snippet.metadata,
      ...metadata
    };

    await this.set(hash, snippet);
  }

  /**
   * Get popular snippets (most recently accessed)
   */
  async getPopularSnippets(limit: number = 10): Promise<Array<{ hash: string; snippet: CodeSnippet }>> {
    const keys = await this.getKeys();
    const snippets: Array<{ hash: string; snippet: CodeSnippet }> = [];

    for (const key of keys) {
      const snippet = await this.get<CodeSnippet>(key);
      if (snippet) {
        snippets.push({ hash: key, snippet });
      }
    }

    // Sort by generatedAt (most recent first)
    return snippets
      .sort((a, b) => b.snippet.generatedAt - a.snippet.generatedAt)
      .slice(0, limit);
  }

  /**
   * Batch cache multiple snippets
   */
  async cacheSnippets(
    snippets: Array<{
      code: string;
      language: string;
      framework?: string;
      dependencies?: string[];
      metadata?: Record<string, any>;
      projectId?: string;
      userId?: string;
    }>
  ): Promise<string[]> {
    const hashes: string[] = [];

    for (const snippet of snippets) {
      const hash = await this.cacheSnippet(
        snippet.code,
        snippet.language,
        snippet
      );
      hashes.push(hash);
    }

    return hashes;
  }
}

// Export singleton instance
export const snippetCacheService = new SnippetCacheService();
