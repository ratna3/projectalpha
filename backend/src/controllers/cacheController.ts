import { Request, Response, NextFunction } from 'express';
import {
  aiCacheService,
  sessionCacheService,
  snippetCacheService,
  templateCacheService,
  cacheInvalidationService,
  InvalidationStrategy
} from '../services/cache';

/**
 * Get overall cache statistics
 */
export const getCacheStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [aiStats, sessionStats, snippetStats, templateStats, invalidationStats] = await Promise.all([
      aiCacheService.getStats(),
      sessionCacheService.getStats(),
      snippetCacheService.getStats(),
      templateCacheService.getStats(),
      cacheInvalidationService.getInvalidationStats()
    ]);

    res.json({
      success: true,
      data: {
        ai: aiStats,
        session: sessionStats,
        snippet: snippetStats,
        template: templateStats,
        invalidation: invalidationStats
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get AI cache statistics
 */
export const getAICacheStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [basicStats, aiSpecificStats] = await Promise.all([
      aiCacheService.getStats(),
      aiCacheService.getAIStats()
    ]);

    res.json({
      success: true,
      data: {
        ...basicStats,
        ...aiSpecificStats
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get session cache statistics
 */
export const getSessionCacheStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [basicStats, sessionSpecificStats] = await Promise.all([
      sessionCacheService.getStats(),
      sessionCacheService.getSessionStats()
    ]);

    res.json({
      success: true,
      data: {
        ...basicStats,
        ...sessionSpecificStats
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get snippet cache statistics
 */
export const getSnippetCacheStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [basicStats, snippetSpecificStats] = await Promise.all([
      snippetCacheService.getStats(),
      snippetCacheService.getSnippetStats()
    ]);

    res.json({
      success: true,
      data: {
        ...basicStats,
        ...snippetSpecificStats
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get template cache statistics
 */
export const getTemplateCacheStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [basicStats, templateSpecificStats] = await Promise.all([
      templateCacheService.getStats(),
      templateCacheService.getTemplateStats()
    ]);

    res.json({
      success: true,
      data: {
        ...basicStats,
        ...templateSpecificStats
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Clear all caches
 */
export const clearAllCaches = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await cacheInvalidationService.invalidateAll();

    res.json({
      success: true,
      message: 'All caches cleared',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Clear specific cache
 */
export const clearCache = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { cacheType } = req.params;

    if (!['ai', 'session', 'snippet', 'template'].includes(cacheType)) {
      res.status(400).json({
        success: false,
        error: 'Invalid cache type'
      });
      return;
    }

    const result = await cacheInvalidationService.invalidateService(
      cacheType as 'ai' | 'session' | 'snippet' | 'template'
    );

    res.json({
      success: true,
      message: `${cacheType} cache cleared`,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Invalidate cache by pattern
 */
export const invalidateByPattern = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { pattern } = req.body;

    if (!pattern) {
      res.status(400).json({
        success: false,
        error: 'Pattern is required'
      });
      return;
    }

    const result = await cacheInvalidationService.invalidateByPattern(pattern);

    res.json({
      success: true,
      message: 'Cache invalidated by pattern',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Invalidate cache by TTL
 */
export const invalidateByTTL = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { cacheType, olderThanHours } = req.body;

    if (!cacheType || !olderThanHours) {
      res.status(400).json({
        success: false,
        error: 'Cache type and olderThanHours are required'
      });
      return;
    }

    if (!['ai', 'session', 'snippet', 'template'].includes(cacheType)) {
      res.status(400).json({
        success: false,
        error: 'Invalid cache type'
      });
      return;
    }

    const result = await cacheInvalidationService.invalidateByTTL(
      cacheType as 'ai' | 'session' | 'snippet' | 'template',
      olderThanHours
    );

    res.json({
      success: true,
      message: 'Cache invalidated by TTL',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get invalidation recommendations
 */
export const getInvalidationRecommendations = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const recommendations = await cacheInvalidationService.getRecommendations();

    res.json({
      success: true,
      data: recommendations
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get AI cache entry
 */
export const getAICacheEntry = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { prompt } = req.body;
    const { context } = req.body;

    if (!prompt) {
      res.status(400).json({
        success: false,
        error: 'Prompt is required'
      });
      return;
    }

    const entry = await aiCacheService.getCachedEntry(prompt, context);

    if (!entry) {
      res.status(404).json({
        success: false,
        error: 'Cache entry not found'
      });
      return;
    }

    res.json({
      success: true,
      data: entry
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get snippet by hash
 */
export const getSnippet = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { hash } = req.params;

    const snippet = await snippetCacheService.getSnippet(hash);

    if (!snippet) {
      res.status(404).json({
        success: false,
        error: 'Snippet not found'
      });
      return;
    }

    res.json({
      success: true,
      data: snippet
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Search snippets
 */
export const searchSnippets = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { language, framework, projectId, userId } = req.query;

    const snippets = await snippetCacheService.searchSnippets({
      language: language as string | undefined,
      framework: framework as string | undefined,
      projectId: projectId as string | undefined,
      userId: userId as string | undefined
    });

    res.json({
      success: true,
      data: snippets
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get template metadata
 */
export const getTemplateMetadata = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const metadata = await templateCacheService.getAllTemplateMetadata();

    res.json({
      success: true,
      data: metadata
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get template by ID
 */
export const getTemplate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { templateId } = req.params;

    const template = await templateCacheService.getCompiledTemplate(templateId);

    if (!template) {
      res.status(404).json({
        success: false,
        error: 'Template not found'
      });
      return;
    }

    res.json({
      success: true,
      data: template
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Invalidate template category
 */
export const invalidateTemplateCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { category } = req.params;

    const deletedCount = await templateCacheService.invalidateCategory(category);

    res.json({
      success: true,
      message: `Invalidated ${deletedCount} templates in category ${category}`,
      data: { deletedCount }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user sessions
 */
export const getUserSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId } = req.params;

    const sessions = await sessionCacheService.getUserSessions(userId);

    res.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user sessions
 */
export const deleteUserSessions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId } = req.params;

    const deletedCount = await sessionCacheService.deleteUserSessions(userId);

    res.json({
      success: true,
      message: `Deleted ${deletedCount} sessions for user ${userId}`,
      data: { deletedCount }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Warm AI cache
 */
export const warmAICache = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { prompts } = req.body;

    if (!Array.isArray(prompts)) {
      res.status(400).json({
        success: false,
        error: 'Prompts must be an array'
      });
      return;
    }

    await aiCacheService.warmCache(prompts);

    res.json({
      success: true,
      message: `Warmed cache with ${prompts.length} prompts`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Warm template cache
 */
export const warmTemplateCache = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { templates } = req.body;

    if (!Array.isArray(templates)) {
      res.status(400).json({
        success: false,
        error: 'Templates must be an array'
      });
      return;
    }

    await templateCacheService.warmCache(templates);

    res.json({
      success: true,
      message: `Warmed cache with ${templates.length} templates`
    });
  } catch (error) {
    next(error);
  }
};
