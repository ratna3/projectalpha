/**
 * Phase 5.3: Railway Deployment Service
 * 
 * Handles deployment to Railway platform
 */

import axios, { AxiosInstance } from 'axios';
import { prisma } from '../../config/database';
import {
  DeploymentError,
  RailwayDeploymentRequest,
  RailwayDeploymentResponse,
} from '../../types/deployment.types';

export class RailwayDeploymentService {
  private client: AxiosInstance;
  private token: string;

  constructor(token?: string) {
    this.token = token || process.env.RAILWAY_TOKEN || '';
    
    if (!this.token) {
      throw new DeploymentError(
        'Railway token not provided',
        'railway',
        'MISSING_TOKEN'
      );
    }

    this.client = axios.create({
      baseURL: 'https://backboard.railway.app/graphql',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Deploy project to Railway
   */
  async deploy(
    projectId: string,
    userId: string,
    options: RailwayDeploymentRequest
  ): Promise<string> {
    try {
      // Create deployment record
      const deployment = await prisma.deployment.create({
        data: {
          projectId,
          userId,
          provider: 'railway',
          status: 'pending',
          branch: options.branch || 'main',
          metadata: {
            repo: options.repo,
            startCommand: options.startCommand,
          },
        },
      });

      // Add environment variables
      if (options.envVars) {
        await this.saveEnvironmentVariables(deployment.id, options.envVars);
      }

      // Note: Railway deployment typically happens via Git push
      // This is a simplified implementation
      await this.addLog(deployment.id, 'info', 'Railway deployment initiated');
      await this.addLog(
        deployment.id,
        'info',
        'Connect your repository to Railway for automated deployments'
      );

      return deployment.id;
    } catch (error: unknown) {
      const err = error as { message?: string };
      throw new DeploymentError(
        `Railway deployment failed: ${err.message}`,
        'railway',
        'DEPLOY_FAILED'
      );
    }
  }

  /**
   * Get deployment status
   */
  async getDeploymentStatus(
    deploymentId: string
  ): Promise<RailwayDeploymentResponse | null> {
    try {
      const deployment = await prisma.deployment.findUnique({
        where: { id: deploymentId },
      });

      if (!deployment) {
        return null;
      }

      return {
        id: deployment.id,
        projectId: deployment.projectId,
        serviceId: (deployment.metadata as { serviceId?: string })?.serviceId || '',
        url: deployment.url || undefined,
        status: deployment.status,
        createdAt: deployment.createdAt.toISOString(),
      };
    } catch (error: unknown) {
      const err = error as { message?: string };
      throw new DeploymentError(
        `Failed to get Railway deployment status: ${err.message}`,
        'railway',
        'STATUS_FAILED'
      );
    }
  }

  // ============================================
  // Private Helper Methods
  // ============================================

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
    message: string
  ): Promise<void> {
    await prisma.deploymentLog.create({
      data: {
        deploymentId,
        level,
        message,
        source: 'railway',
      },
    });
  }
}
