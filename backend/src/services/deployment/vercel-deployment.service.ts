/**
 * Phase 5.3: Vercel Deployment Service
 * 
 * Handles deployment to Vercel platform with real-time build logs
 */

import axios, { AxiosInstance } from 'axios';
import prisma from '../../config/database';
import {
  DeploymentError,
  VercelDeploymentRequest,
  VercelDeploymentResponse,
  VercelProject,
  VercelTeam,
  VercelDomain,
  DeploymentStatus,
} from '../../types/deployment.types';

export class VercelDeploymentService {
  private client: AxiosInstance;
  private token: string;

  constructor(token?: string) {
    this.token = token || process.env.VERCEL_TOKEN || '';
    
    if (!this.token) {
      throw new DeploymentError(
        'Vercel token not provided',
        'vercel',
        'MISSING_TOKEN'
      );
    }

    this.client = axios.create({
      baseURL: 'https://api.vercel.com',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Deploy project to Vercel
   */
  async deploy(
    projectId: string,
    userId: string,
    files: Array<{ file: string; data: string }>,
    options: {
      name: string;
      target?: 'production' | 'preview';
      envVars?: Record<string, string>;
      buildCommand?: string;
      framework?: string;
      teamId?: string;
    }
  ): Promise<string> {
    try {
      // Create deployment record
      const deployment = await prisma.deployment.create({
        data: {
          projectId,
          userId,
          provider: 'vercel',
          status: 'pending',
          branch: options.target === 'production' ? 'main' : 'preview',
          metadata: {
            framework: options.framework,
            buildCommand: options.buildCommand,
          },
        },
      });

      // Add environment variables
      if (options.envVars) {
        await this.saveEnvironmentVariables(deployment.id, options.envVars);
      }

      // Prepare Vercel deployment request
      const vercelRequest: VercelDeploymentRequest = {
        projectId,
        name: options.name,
        files: files.map(f => ({
          file: f.file,
          data: Buffer.from(f.data).toString('base64'),
        })),
        target: options.target || 'preview',
        envVars: options.envVars,
        buildCommand: options.buildCommand,
        framework: options.framework,
      };

      // Create deployment on Vercel
      const endpoint = options.teamId 
        ? `/v13/deployments?teamId=${options.teamId}`
        : '/v13/deployments';

      const response = await this.client.post<VercelDeploymentResponse>(
        endpoint,
        vercelRequest
      );

      const vercelDeployment = response.data;

      // Update deployment record
      await prisma.deployment.update({
        where: { id: deployment.id },
        data: {
          status: this.mapVercelStatus(vercelDeployment.readyState),
          url: vercelDeployment.url,
          previewUrl: vercelDeployment.deploymentUrl,
          metadata: {
            vercelId: vercelDeployment.id,
            framework: options.framework,
            buildCommand: options.buildCommand,
          },
        },
      });

      // Log deployment creation
      await this.addLog(deployment.id, 'info', 'Deployment created on Vercel');

      // Start polling for status updates
      this.pollDeploymentStatus(deployment.id, vercelDeployment.id, options.teamId);

      return deployment.id;
    } catch (error: any) {
      throw new DeploymentError(
        `Vercel deployment failed: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code,
        error.response?.data
      );
    }
  }

  /**
   * Get deployment status from Vercel
   */
  async getDeploymentStatus(
    deploymentId: string,
    vercelDeploymentId: string,
    teamId?: string
  ): Promise<VercelDeploymentResponse> {
    try {
      const endpoint = teamId
        ? `/v13/deployments/${vercelDeploymentId}?teamId=${teamId}`
        : `/v13/deployments/${vercelDeploymentId}`;

      const response = await this.client.get<VercelDeploymentResponse>(endpoint);
      return response.data;
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to get Vercel deployment status: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  /**
   * Get deployment logs from Vercel
   */
  async getDeploymentLogs(
    vercelDeploymentId: string,
    teamId?: string
  ): Promise<Array<{ timestamp: number; text: string; source: string }>> {
    try {
      const endpoint = teamId
        ? `/v2/deployments/${vercelDeploymentId}/events?teamId=${teamId}`
        : `/v2/deployments/${vercelDeploymentId}/events`;

      const response = await this.client.get(endpoint);
      return response.data;
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to get Vercel logs: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  /**
   * List Vercel projects
   */
  async listProjects(teamId?: string): Promise<VercelProject[]> {
    try {
      const endpoint = teamId
        ? `/v9/projects?teamId=${teamId}`
        : '/v9/projects';

      const response = await this.client.get(endpoint);
      return response.data.projects || [];
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to list Vercel projects: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  /**
   * List Vercel teams
   */
  async listTeams(): Promise<VercelTeam[]> {
    try {
      const response = await this.client.get('/v2/teams');
      return response.data.teams || [];
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to list Vercel teams: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  /**
   * Add custom domain to deployment
   */
  async addDomain(
    projectName: string,
    domain: string,
    teamId?: string
  ): Promise<VercelDomain> {
    try {
      const endpoint = teamId
        ? `/v10/projects/${projectName}/domains?teamId=${teamId}`
        : `/v10/projects/${projectName}/domains`;

      const response = await this.client.post(endpoint, {
        name: domain,
      });

      return response.data;
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to add domain: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  /**
   * Promote preview deployment to production
   */
  async promoteToProduction(
    deploymentId: string,
    vercelDeploymentId: string,
    teamId?: string
  ): Promise<void> {
    try {
      const endpoint = teamId
        ? `/v13/deployments/${vercelDeploymentId}/promote?teamId=${teamId}`
        : `/v13/deployments/${vercelDeploymentId}/promote`;

      await this.client.post(endpoint);

      // Update local deployment record
      await prisma.deployment.update({
        where: { id: deploymentId },
        data: {
          branch: 'main',
          metadata: {
            promoted: true,
            promotedAt: new Date().toISOString(),
          },
        },
      });

      await this.addLog(deploymentId, 'info', 'Deployment promoted to production');
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to promote deployment: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  /**
   * Cancel a deployment
   */
  async cancelDeployment(
    deploymentId: string,
    vercelDeploymentId: string,
    teamId?: string
  ): Promise<void> {
    try {
      const endpoint = teamId
        ? `/v12/deployments/${vercelDeploymentId}/cancel?teamId=${teamId}`
        : `/v12/deployments/${vercelDeploymentId}/cancel`;

      await this.client.patch(endpoint);

      await prisma.deployment.update({
        where: { id: deploymentId },
        data: { status: 'canceled' },
      });

      await this.addLog(deploymentId, 'info', 'Deployment canceled');
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to cancel deployment: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  /**
   * Delete a deployment
   */
  async deleteDeployment(
    vercelDeploymentId: string,
    teamId?: string
  ): Promise<void> {
    try {
      const endpoint = teamId
        ? `/v13/deployments/${vercelDeploymentId}?teamId=${teamId}`
        : `/v13/deployments/${vercelDeploymentId}`;

      await this.client.delete(endpoint);
    } catch (error: any) {
      throw new DeploymentError(
        `Failed to delete deployment: ${error.message}`,
        'vercel',
        error.response?.data?.error?.code
      );
    }
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Poll deployment status until completion
   */
  private async pollDeploymentStatus(
    deploymentId: string,
    vercelDeploymentId: string,
    teamId?: string
  ): Promise<void> {
    const pollInterval = 5000; // 5 seconds
    const maxPolls = 120; // 10 minutes max
    let polls = 0;

    const poll = async () => {
      try {
        const status = await this.getDeploymentStatus(
          deploymentId,
          vercelDeploymentId,
          teamId
        );

        const mappedStatus = this.mapVercelStatus(status.readyState);

        // Update deployment status
        await prisma.deployment.update({
          where: { id: deploymentId },
          data: {
            status: mappedStatus,
            url: status.url,
            buildTime: status.ready && status.buildingAt
              ? Math.floor((status.ready - status.buildingAt) / 1000)
              : undefined,
            deployedAt: status.ready ? new Date(status.ready) : undefined,
          },
        });

        // Fetch and save logs
        const logs = await this.getDeploymentLogs(vercelDeploymentId, teamId);
        for (const log of logs) {
          await this.addLog(
            deploymentId,
            'info',
            log.text,
            log.source
          );
        }

        // Stop polling if deployment is complete or failed
        if (['ready', 'error', 'canceled'].includes(mappedStatus)) {
          return;
        }

        // Continue polling
        polls++;
        if (polls < maxPolls) {
          setTimeout(poll, pollInterval);
        } else {
          await this.addLog(deploymentId, 'warn', 'Deployment polling timeout');
        }
      } catch (error: any) {
        await this.addLog(
          deploymentId,
          'error',
          `Polling error: ${error.message}`
        );
      }
    };

    // Start polling after initial delay
    setTimeout(poll, pollInterval);
  }

  /**
   * Map Vercel status to our deployment status
   */
  private mapVercelStatus(
    vercelStatus: 'QUEUED' | 'BUILDING' | 'READY' | 'ERROR' | 'CANCELED'
  ): DeploymentStatus {
    const statusMap: Record<string, DeploymentStatus> = {
      QUEUED: 'pending',
      BUILDING: 'building',
      READY: 'ready',
      ERROR: 'error',
      CANCELED: 'canceled',
    };

    return statusMap[vercelStatus] || 'pending';
  }

  /**
   * Save environment variables
   */
  private async saveEnvironmentVariables(
    deploymentId: string,
    envVars: Record<string, string>
  ): Promise<void> {
    const entries = Object.entries(envVars).map(([key, value]) => ({
      deploymentId,
      key,
      value,
      isSecret: this.isSecretKey(key),
    }));

    await prisma.deploymentEnvironment.createMany({
      data: entries,
    });
  }

  /**
   * Check if environment variable key is a secret
   */
  private isSecretKey(key: string): boolean {
    const secretPatterns = [
      /SECRET/i,
      /TOKEN/i,
      /KEY/i,
      /PASSWORD/i,
      /PRIVATE/i,
      /API_KEY/i,
    ];

    return secretPatterns.some(pattern => pattern.test(key));
  }

  /**
   * Add deployment log
   */
  private async addLog(
    deploymentId: string,
    level: 'info' | 'warn' | 'error' | 'debug',
    message: string,
    source?: string
  ): Promise<void> {
    await prisma.deploymentLog.create({
      data: {
        deploymentId,
        level,
        message,
        source: source || 'system',
      },
    });
  }
}
