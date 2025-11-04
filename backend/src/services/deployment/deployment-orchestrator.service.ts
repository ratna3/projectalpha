/**
 * Phase 5.3: Deployment Orchestrator Service
 * 
 * Unified deployment interface that coordinates all deployment providers
 */

import { prisma } from '../../config/database';
import {
  DeploymentProvider,
  DeploymentRequest,
  DeploymentResponse,
  DeploymentDetails,
  DeploymentStatistics,
  DeploymentError,
} from '../../types/deployment.types';
import { VercelDeploymentService } from './vercel-deployment.service';
import { GitHubIntegrationService } from './github-integration.service';
import { DockerExportService } from './docker-export.service';
import { RailwayDeploymentService } from './railway-deployment.service';
import { NetlifyDeploymentService } from './netlify-deployment.service';

export class DeploymentOrchestratorService {
  private vercelService?: VercelDeploymentService;
  private githubService?: GitHubIntegrationService;
  private dockerService: DockerExportService;
  private railwayService?: RailwayDeploymentService;
  private netlifyService?: NetlifyDeploymentService;

  constructor() {
    this.dockerService = new DockerExportService();

    // Initialize services if tokens are available
    try {
      if (process.env.VERCEL_TOKEN) {
        this.vercelService = new VercelDeploymentService();
      }
      if (process.env.GITHUB_TOKEN) {
        this.githubService = new GitHubIntegrationService();
      }
      if (process.env.RAILWAY_TOKEN) {
        this.railwayService = new RailwayDeploymentService();
      }
      if (process.env.NETLIFY_TOKEN) {
        this.netlifyService = new NetlifyDeploymentService();
      }
    } catch (error) {
      // Services will be unavailable if tokens are missing
      console.warn('Some deployment services unavailable due to missing tokens');
    }
  }

  /**
   * Deploy project to selected provider
   */
  async deploy(
    userId: string,
    request: DeploymentRequest
  ): Promise<DeploymentResponse> {
    try {
      // Get project files
      const files = await this.getProjectFiles(request.projectId);

      let deploymentId: string;

      switch (request.provider) {
        case 'vercel':
          deploymentId = await this.deployToVercel(userId, request, files);
          break;
        case 'netlify':
          deploymentId = await this.deployToNetlify(userId, request, files);
          break;
        case 'railway':
          deploymentId = await this.deployToRailway(userId, request);
          break;
        case 'docker':
          deploymentId = await this.exportToDocker(userId, request);
          break;
        default:
          throw new DeploymentError(
            `Unsupported provider: ${request.provider}`,
            request.provider,
            'UNSUPPORTED_PROVIDER'
          );
      }

      // Get deployment details
      const deployment = await this.getDeployment(deploymentId);
      if (!deployment) {
        throw new DeploymentError(
          'Deployment created but not found',
          request.provider,
          'DEPLOYMENT_NOT_FOUND'
        );
      }

      return this.mapToResponse(deployment);
    } catch (error) {
      if (error instanceof DeploymentError) {
        throw error;
      }
      throw new DeploymentError(
        `Deployment failed: ${(error as Error).message}`,
        request.provider,
        'DEPLOY_FAILED'
      );
    }
  }

  /**
   * Get deployment details
   */
  async getDeployment(deploymentId: string): Promise<DeploymentDetails | null> {
    const deployment = await prisma.deployment.findUnique({
      where: { id: deploymentId },
      include: {
        logs: {
          orderBy: { timestamp: 'desc' },
          take: 100,
        },
        environments: true,
      },
    });

    if (!deployment) {
      return null;
    }

    return {
      id: deployment.id,
      projectId: deployment.projectId,
      provider: deployment.provider as DeploymentProvider,
      status: deployment.status as any,
      url: deployment.url || undefined,
      previewUrl: deployment.previewUrl || undefined,
      buildTime: deployment.buildTime || undefined,
      deployedAt: deployment.deployedAt || undefined,
      createdAt: deployment.createdAt,
      branch: deployment.branch,
      commitHash: deployment.commitHash || undefined,
      errorMessage: deployment.errorMessage || undefined,
      metadata: deployment.metadata as Record<string, unknown> | undefined,
      logs: deployment.logs.map(log => ({
        id: log.id,
        timestamp: log.timestamp,
        level: log.level as any,
        message: log.message,
        source: log.source || undefined,
      })),
      environments: deployment.environments.map(env => ({
        key: env.key,
        value: env.value,
        isSecret: env.isSecret,
      })),
    };
  }

  /**
   * List deployments for a project
   */
  async listDeployments(
    projectId: string,
    options?: {
      provider?: DeploymentProvider;
      status?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<{ deployments: DeploymentResponse[]; total: number }> {
    const where: any = { projectId };
    
    if (options?.provider) {
      where.provider = options.provider;
    }
    
    if (options?.status) {
      where.status = options.status;
    }

    const [deployments, total] = await Promise.all([
      prisma.deployment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: options?.limit || 50,
        skip: options?.offset || 0,
      }),
      prisma.deployment.count({ where }),
    ]);

    return {
      deployments: deployments.map(d => this.mapToResponse(d)),
      total,
    };
  }

  /**
   * Redeploy existing deployment
   */
  async redeploy(deploymentId: string, userId: string): Promise<DeploymentResponse> {
    const existingDeployment = await prisma.deployment.findUnique({
      where: { id: deploymentId },
    });

    if (!existingDeployment) {
      throw new DeploymentError(
        'Deployment not found',
        'vercel',
        'NOT_FOUND'
      );
    }

    // Create new deployment with same settings
    return this.deploy(userId, {
      projectId: existingDeployment.projectId,
      provider: existingDeployment.provider as DeploymentProvider,
      branch: existingDeployment.branch,
    });
  }

  /**
   * Cancel ongoing deployment
   */
  async cancelDeployment(deploymentId: string): Promise<void> {
    const deployment = await prisma.deployment.findUnique({
      where: { id: deploymentId },
    });

    if (!deployment) {
      throw new DeploymentError(
        'Deployment not found',
        'vercel',
        'NOT_FOUND'
      );
    }

    if (!['pending', 'building'].includes(deployment.status)) {
      throw new DeploymentError(
        'Can only cancel pending or building deployments',
        deployment.provider as DeploymentProvider,
        'INVALID_STATUS'
      );
    }

    // Cancel on provider (if supported)
    if (deployment.provider === 'vercel' && this.vercelService) {
      const vercelId = (deployment.metadata as any)?.vercelId;
      if (vercelId) {
        await this.vercelService.cancelDeployment(deploymentId, vercelId);
      }
    }

    // Update status
    await prisma.deployment.update({
      where: { id: deploymentId },
      data: { status: 'canceled' },
    });
  }

  /**
   * Delete deployment
   */
  async deleteDeployment(deploymentId: string): Promise<void> {
    const deployment = await prisma.deployment.findUnique({
      where: { id: deploymentId },
    });

    if (!deployment) {
      throw new DeploymentError(
        'Deployment not found',
        'vercel',
        'NOT_FOUND'
      );
    }

    // Delete from provider (if supported)
    if (deployment.provider === 'vercel' && this.vercelService) {
      const vercelId = (deployment.metadata as any)?.vercelId;
      if (vercelId) {
        try {
          await this.vercelService.deleteDeployment(vercelId);
        } catch (error) {
          // Continue even if provider deletion fails
          console.error('Failed to delete from Vercel:', error);
        }
      }
    }

    // Delete from database
    await prisma.deployment.delete({
      where: { id: deploymentId },
    });
  }

  /**
   * Get deployment statistics
   */
  async getStatistics(projectId?: string): Promise<DeploymentStatistics> {
    const where = projectId ? { projectId } : {};

    const [total, deployments] = await Promise.all([
      prisma.deployment.count({ where }),
      prisma.deployment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    // Count by provider
    const byProvider = await prisma.deployment.groupBy({
      by: ['provider'],
      where,
      _count: true,
    });

    // Count by status
    const byStatus = await prisma.deployment.groupBy({
      by: ['status'],
      where,
      _count: true,
    });

    // Calculate average build time
    const avgBuildTime = await prisma.deployment.aggregate({
      where: {
        ...where,
        buildTime: { not: null },
      },
      _avg: { buildTime: true },
    });

    // Calculate success rate
    const successful = await prisma.deployment.count({
      where: { ...where, status: 'ready' },
    });

    return {
      total,
      byProvider: byProvider.reduce((acc, item) => {
        acc[item.provider as DeploymentProvider] = item._count;
        return acc;
      }, {} as Record<DeploymentProvider, number>),
      byStatus: byStatus.reduce((acc, item) => {
        acc[item.status as any] = item._count;
        return acc;
      }, {} as Record<string, number>),
      averageBuildTime: avgBuildTime._avg.buildTime || 0,
      successRate: total > 0 ? (successful / total) * 100 : 0,
      recentDeployments: deployments.map(d => this.mapToResponse(d)),
    };
  }

  // ============================================
  // Private Provider-Specific Methods
  // ============================================

  private async deployToVercel(
    userId: string,
    request: DeploymentRequest,
    files: Array<{ file: string; data: string }>
  ): Promise<string> {
    if (!this.vercelService) {
      throw new DeploymentError(
        'Vercel service not configured',
        'vercel',
        'SERVICE_UNAVAILABLE'
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: request.projectId },
    });

    if (!project) {
      throw new DeploymentError(
        'Project not found',
        'vercel',
        'PROJECT_NOT_FOUND'
      );
    }

    return this.vercelService.deploy(request.projectId, userId, files, {
      name: project.name,
      target: request.branch === 'main' ? 'production' : 'preview',
      envVars: request.envVars,
      buildCommand: request.buildCommand,
      framework: request.framework,
    });
  }

  private async deployToNetlify(
    userId: string,
    request: DeploymentRequest,
    files: Array<{ file: string; data: string }>
  ): Promise<string> {
    if (!this.netlifyService) {
      throw new DeploymentError(
        'Netlify service not configured',
        'netlify',
        'SERVICE_UNAVAILABLE'
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: request.projectId },
    });

    if (!project) {
      throw new DeploymentError(
        'Project not found',
        'netlify',
        'PROJECT_NOT_FOUND'
      );
    }

    const filesObj = files.reduce((acc, file) => {
      acc[file.file] = file.data;
      return acc;
    }, {} as Record<string, string>);

    return this.netlifyService.deploy(request.projectId, userId, {
      projectId: request.projectId,
      name: project.name,
      files: filesObj,
      buildCommand: request.buildCommand,
      publishDir: request.outputDir,
      envVars: request.envVars,
    });
  }

  private async deployToRailway(
    userId: string,
    request: DeploymentRequest
  ): Promise<string> {
    if (!this.railwayService) {
      throw new DeploymentError(
        'Railway service not configured',
        'railway',
        'SERVICE_UNAVAILABLE'
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: request.projectId },
    });

    if (!project) {
      throw new DeploymentError(
        'Project not found',
        'railway',
        'PROJECT_NOT_FOUND'
      );
    }

    return this.railwayService.deploy(request.projectId, userId, {
      projectId: request.projectId,
      name: project.name,
      branch: request.branch,
      envVars: request.envVars,
    });
  }

  private async exportToDocker(
    userId: string,
    request: DeploymentRequest
  ): Promise<string> {
    const dockerConfig = await this.dockerService.generateDockerConfig({
      projectId: request.projectId,
      framework: request.framework || 'react',
      nodeVersion: '18',
      includeCompose: true,
    });

    // Create deployment record
    const deployment = await prisma.deployment.create({
      data: {
        projectId: request.projectId,
        userId,
        provider: 'docker',
        status: 'ready',
        metadata: {
          dockerfile: dockerConfig.dockerfile,
          dockerignore: dockerConfig.dockerignore,
          dockerCompose: dockerConfig.dockerCompose,
          buildScript: dockerConfig.buildScript,
        },
      },
    });

    return deployment.id;
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  private async getProjectFiles(
    projectId: string
  ): Promise<Array<{ file: string; data: string }>> {
    const files = await prisma.file.findMany({
      where: { projectId },
    });

    return files.map(file => ({
      file: file.path,
      data: file.content,
    }));
  }

  private mapToResponse(deployment: any): DeploymentResponse {
    return {
      id: deployment.id,
      projectId: deployment.projectId,
      provider: deployment.provider,
      status: deployment.status,
      url: deployment.url || undefined,
      previewUrl: deployment.previewUrl || undefined,
      buildTime: deployment.buildTime || undefined,
      deployedAt: deployment.deployedAt || undefined,
      createdAt: deployment.createdAt,
    };
  }
}
