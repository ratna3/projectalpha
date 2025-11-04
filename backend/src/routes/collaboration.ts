import express from 'express';
import { authenticate } from '../middleware/auth';
import * as collaborationController from '../controllers/collaborationController';

const router = express.Router();

// ============================================
// SHARE ROUTES
// ============================================

router.post('/shares', authenticate, collaborationController.createShare);
router.get('/shares/project/:projectId', authenticate, collaborationController.listShares);
router.get('/shares/:token', collaborationController.getShareByToken);
router.put('/shares/:shareId', authenticate, collaborationController.updateShare);
router.delete('/shares/:shareId', authenticate, collaborationController.deleteShare);
router.post('/shares/:token/access', collaborationController.accessShare);

// ============================================
// COLLABORATOR ROUTES
// ============================================

router.post('/collaborators', authenticate, collaborationController.addCollaborator);
router.get(
  '/collaborators/project/:projectId',
  authenticate,
  collaborationController.listCollaborators
);
router.put(
  '/collaborators/:collaboratorId',
  authenticate,
  collaborationController.updateCollaborator
);
router.delete(
  '/collaborators/:collaboratorId',
  authenticate,
  collaborationController.removeCollaborator
);
router.get(
  '/presence/project/:projectId',
  authenticate,
  collaborationController.getPresence
);

// ============================================
// COMMENT ROUTES
// ============================================

router.post('/comments', authenticate, collaborationController.createComment);
router.get(
  '/comments/project/:projectId',
  authenticate,
  collaborationController.listComments
);
router.get('/comments/:commentId/thread', authenticate, collaborationController.getCommentThread);
router.put('/comments/:commentId', authenticate, collaborationController.updateComment);
router.delete('/comments/:commentId', authenticate, collaborationController.deleteComment);
router.post('/comments/:commentId/resolve', authenticate, collaborationController.resolveComment);

// ============================================
// ACTIVITY ROUTES
// ============================================

router.get(
  '/activity/project/:projectId',
  authenticate,
  collaborationController.getActivityFeed
);
router.get(
  '/activity/project/:projectId/stats',
  authenticate,
  collaborationController.getActivityStats
);

// ============================================
// FORK ROUTES
// ============================================

router.post('/forks', authenticate, collaborationController.forkProject);
router.get('/forks/project/:projectId', authenticate, collaborationController.listForks);
router.post('/forks/:forkId/sync', authenticate, collaborationController.syncFork);

export default router;
