import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as cacheController from '../controllers/cacheController';

const router = Router();

// All cache routes require authentication
router.use(authenticate);

// Cache statistics
router.get('/stats', cacheController.getCacheStats);
router.get('/stats/ai', cacheController.getAICacheStats);
router.get('/stats/session', cacheController.getSessionCacheStats);
router.get('/stats/snippet', cacheController.getSnippetCacheStats);
router.get('/stats/template', cacheController.getTemplateCacheStats);

// Cache invalidation
router.post('/invalidate/all', cacheController.clearAllCaches);
router.post('/invalidate/:cacheType', cacheController.clearCache);
router.post('/invalidate/pattern', cacheController.invalidateByPattern);
router.post('/invalidate/ttl', cacheController.invalidateByTTL);
router.get('/invalidate/recommendations', cacheController.getInvalidationRecommendations);

// AI Cache
router.post('/ai/get', cacheController.getAICacheEntry);
router.post('/ai/warm', cacheController.warmAICache);

// Snippet Cache
router.get('/snippet/:hash', cacheController.getSnippet);
router.get('/snippets/search', cacheController.searchSnippets);

// Template Cache
router.get('/template/metadata', cacheController.getTemplateMetadata);
router.get('/template/:templateId', cacheController.getTemplate);
router.post('/template/invalidate/:category', cacheController.invalidateTemplateCategory);
router.post('/template/warm', cacheController.warmTemplateCache);

// Session Cache
router.get('/session/user/:userId', cacheController.getUserSessions);
router.delete('/session/user/:userId', cacheController.deleteUserSessions);

export default router;
