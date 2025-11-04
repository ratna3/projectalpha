/**
 * Phase 5.3: Deployment Routes
 * 
 * API routes for deployment operations
 */

import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as deploymentController from '../controllers/deploymentController';

const router = Router();

// ============================================
// General Deployment Routes
// ============================================

// Deploy project (requires authentication)
router.post('/deploy', authenticate, deploymentController.deployProject);

// List all deployments
router.get('/', deploymentController.listDeployments);

// Get deployment statistics
router.get('/statistics', deploymentController.getStatistics);

// Get deployment details
router.get('/:id', deploymentController.getDeployment);

// Redeploy existing deployment (requires authentication)
router.post('/:id/redeploy', authenticate, deploymentController.redeployProject);

// Cancel ongoing deployment (requires authentication)
router.post('/:id/cancel', authenticate, deploymentController.cancelDeployment);

// Delete deployment (requires authentication)
router.delete('/:id', authenticate, deploymentController.deleteDeployment);

// ============================================
// Vercel Routes
// ============================================

// List Vercel teams
router.get('/vercel/teams', deploymentController.listVercelTeams);

// List Vercel projects
router.get('/vercel/projects', deploymentController.listVercelProjects);

// Get Vercel deployment logs
router.get('/vercel/:deploymentId/logs', deploymentController.getVercelLogs);

// Promote Vercel deployment to production (requires authentication)
router.post(
  '/vercel/:deploymentId/promote',
  authenticate,
  deploymentController.promoteVercelDeployment
);

// Add custom domain to Vercel (requires authentication)
router.post('/vercel/domains', authenticate, deploymentController.addVercelDomain);

// ============================================
// GitHub Routes
// ============================================

// Connect GitHub account (requires authentication)
router.post('/github/connect', authenticate, deploymentController.connectGitHub);

// Create GitHub repository (requires authentication)
router.post(
  '/github/create-repo',
  authenticate,
  deploymentController.createGitHubRepo
);

// Push files to GitHub (requires authentication)
router.post('/github/push', authenticate, deploymentController.pushToGitHub);

// List GitHub repositories
router.get('/github/repos', deploymentController.listGitHubRepos);

// Setup GitHub webhook (requires authentication)
router.post('/github/webhook', authenticate, deploymentController.setupGitHubWebhook);

// Disconnect GitHub repository (requires authentication)
router.delete(
  '/github/:repositoryId',
  authenticate,
  deploymentController.disconnectGitHub
);

// ============================================
// Docker Export Routes
// ============================================

// Generate Dockerfile (requires authentication)
router.post('/docker/generate', authenticate, deploymentController.generateDockerfile);

// Export project as Docker archive
router.get('/docker/:projectId/export', deploymentController.exportDockerProject);

export default router;
