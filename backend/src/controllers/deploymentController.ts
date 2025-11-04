/**
 * Phase 5.3: Deployment Controller
 * 
 * Handles all deployment-related HTTP requests
 */

import { Request, Response } from 'express';
import {
  DeploymentOrchestratorService,
  VercelDeploymentService,
  GitHubIntegrationService,
  DockerExportService,
  DeploymentRequest,
} from '../services/deployment';

const orchestrator = new DeploymentOrchestratorService();
const dockerService = new DockerExportService();

// ============================================
// General Deployment Endpoints
// ============================================

/**
 * Deploy project to selected provider
 * POST /api/deployments/deploy
 */
export const deployProject = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const request: DeploymentRequest = req.body;

    const deployment = await orchestrator.deploy(userId, request);
    res.status(201).json(deployment);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * List all deployments
 * GET /api/deployments
 */
export const listDeployments = async (req: Request, res: Response) => {
  try {
    const { projectId, provider, status, limit, offset } = req.query;

    const result = await orchestrator.listDeployments(projectId as string, {
      provider: provider as any,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });

    res.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Get deployment details
 * GET /api/deployments/:id
 */
export const getDeployment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const deployment = await orchestrator.getDeployment(id);
    
    if (!deployment) {
      return res.status(404).json({ error: 'Deployment not found' });
    }

    res.json(deployment);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Redeploy existing deployment
 * POST /api/deployments/:id/redeploy
 */
export const redeployProject = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { id } = req.params;

    const deployment = await orchestrator.redeploy(id, userId);
    res.json(deployment);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Cancel ongoing deployment
 * POST /api/deployments/:id/cancel
 */
export const cancelDeployment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await orchestrator.cancelDeployment(id);
    res.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Delete deployment
 * DELETE /api/deployments/:id
 */
export const deleteDeployment = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await orchestrator.deleteDeployment(id);
    res.status(204).send();
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Get deployment statistics
 * GET /api/deployments/statistics
 */
export const getStatistics = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.query;

    const stats = await orchestrator.getStatistics(projectId as string);
    res.json(stats);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

// ============================================
// Vercel Endpoints
// ============================================

/**
 * List Vercel projects
 * GET /api/deployments/vercel/projects
 */
export const listVercelProjects = async (req: Request, res: Response) => {
  try {
    const { teamId } = req.query;
    const vercelService = new VercelDeploymentService();

    const projects = await vercelService.listProjects(teamId as string);
    res.json(projects);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * List Vercel teams
 * GET /api/deployments/vercel/teams
 */
export const listVercelTeams = async (req: Request, res: Response) => {
  try {
    const vercelService = new VercelDeploymentService();

    const teams = await vercelService.listTeams();
    res.json(teams);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Get Vercel deployment logs
 * GET /api/deployments/vercel/:deploymentId/logs
 */
export const getVercelLogs = async (req: Request, res: Response) => {
  try {
    const { deploymentId } = req.params;
    const { teamId } = req.query;
    const vercelService = new VercelDeploymentService();

    const logs = await vercelService.getDeploymentLogs(
      deploymentId,
      teamId as string
    );
    res.json(logs);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Promote Vercel deployment to production
 * POST /api/deployments/vercel/:deploymentId/promote
 */
export const promoteVercelDeployment = async (req: Request, res: Response) => {
  try {
    const { deploymentId } = req.params;
    const { vercelId, teamId } = req.body;
    const vercelService = new VercelDeploymentService();

    await vercelService.promoteToProduction(deploymentId, vercelId, teamId);
    res.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Add custom domain to Vercel project
 * POST /api/deployments/vercel/domains
 */
export const addVercelDomain = async (req: Request, res: Response) => {
  try {
    const { projectName, domain, teamId } = req.body;
    const vercelService = new VercelDeploymentService();

    const result = await vercelService.addDomain(projectName, domain, teamId);
    res.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

// ============================================
// GitHub Endpoints
// ============================================

/**
 * Connect GitHub account
 * POST /api/deployments/github/connect
 */
export const connectGitHub = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { accessToken } = req.body;
    const githubService = new GitHubIntegrationService(accessToken);

    const user = await githubService.connectAccount(userId, accessToken);
    res.json(user);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Create GitHub repository
 * POST /api/deployments/github/create-repo
 */
export const createGitHubRepo = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { projectId, name, description, isPrivate, autoInit } = req.body;
    const githubService = new GitHubIntegrationService();

    const repoId = await githubService.createRepository(projectId, userId, {
      name,
      description,
      isPrivate,
      autoInit,
    });

    res.status(201).json({ id: repoId });
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Push files to GitHub repository
 * POST /api/deployments/github/push
 */
export const pushToGitHub = async (req: Request, res: Response) => {
  try {
    const { repositoryId, files, commitMessage, branch } = req.body;
    const githubService = new GitHubIntegrationService();

    const commit = await githubService.pushFiles(
      repositoryId,
      files,
      commitMessage,
      branch
    );

    res.json(commit);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * List GitHub repositories
 * GET /api/deployments/github/repos
 */
export const listGitHubRepos = async (req: Request, res: Response) => {
  try {
    const { type } = req.query;
    const githubService = new GitHubIntegrationService();

    const repos = await githubService.listRepositories(type as any);
    res.json(repos);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Setup GitHub webhook
 * POST /api/deployments/github/webhook
 */
export const setupGitHubWebhook = async (req: Request, res: Response) => {
  try {
    const { repositoryId, webhookUrl, events } = req.body;
    const githubService = new GitHubIntegrationService();

    const webhook = await githubService.setupWebhook(
      repositoryId,
      webhookUrl,
      events
    );

    res.json(webhook);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Disconnect GitHub repository
 * DELETE /api/deployments/github/:repositoryId
 */
export const disconnectGitHub = async (req: Request, res: Response) => {
  try {
    const { repositoryId } = req.params;
    const githubService = new GitHubIntegrationService();

    await githubService.disconnectRepository(repositoryId);
    res.status(204).send();
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

// ============================================
// Docker Export Endpoints
// ============================================

/**
 * Generate Dockerfile
 * POST /api/deployments/docker/generate
 */
export const generateDockerfile = async (req: Request, res: Response) => {
  try {
    const { projectId, framework, nodeVersion, includeCompose } = req.body;

    const config = await dockerService.generateDockerConfig({
      projectId,
      framework,
      nodeVersion,
      includeCompose,
    });

    res.json(config);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};

/**
 * Export project as Docker archive
 * GET /api/deployments/docker/:projectId/export
 */
export const exportDockerProject = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { framework } = req.query;

    const config = await dockerService.generateDockerConfig({
      projectId,
      framework: (framework as any) || 'react',
      nodeVersion: '18',
      includeCompose: true,
    });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="docker-config.json"`
    );
    res.json(config);
  } catch (error: unknown) {
    const err = error as Error;
    res.status(500).json({ error: err.message });
  }
};
