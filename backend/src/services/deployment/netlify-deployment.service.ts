/**
 * Phase 5.3: Netlify Deployment Service
 * 
 * Handles deployment to Netlify platform
 */

import axios, { AxiosInstance } from 'axios';
import { prisma } from '../../config/database';
import {
  DeploymentError,
  NetlifyDeploymentRequest,
  NetlifyDeploymentResponse,
} from '../../types/deployment.types';

export class NetlifyDeploymentService {
  private client: AxiosInstance;
  private token: string;

  constructor(token?: string) {
    this.token = token || process.env.NETLIFY_TOKEN || '';
    
    if (!this.token) {
      throw new DeploymentError(
        'Netlify token not provided',
        'netlify',
        'MISSING_TOKEN'
      );
    }

    this.client = axios.create({
      baseURL: 'https://api.netlify.com/api/v1',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Deploy project to Netlify
   */
  async deploy(
    projectId: string,
    userId: string,
    options: NetlifyDeploymentRequest
  ): Promise<string> {
    try {
      // Create deployment record
      const deployment = await prisma.deployment.create({
        data: {
          projectId,
          userId,
          provider: 'netlify',
          status: 'pending',
          metadata: {
            buildCommand: options.buildCommand,
            publishDir: options.publishDir,
          },
        },
      });

      // Add environment variables
      if (options.envVars) {
        await this.saveEnvironmentVariables(deployment.id, options.envVars);
      }

      // Create a site if it doesn't exist
      const site = await this.getOrCreateSite(options.name);

      // Deploy files
      const netlifyDeployment = await this.deployFiles(
        site.id,
        options.files
      );

      // Update deployment record
      await prisma.deployment.update({
        where: { id: deployment.id },
        data: {
          status: this.mapNetlifyStatus(netlifyDeployment.state),
          url: netlifyDeployment.url,
          previewUrl: netlifyDeployment.deploy_url,
          metadata: {
            netlifyId: netlifyDeployment.id,
            siteId: netlifyDeployment.site_id,
            buildCommand: options.buildCommand,
            publishDir: options.publishDir,
          },
        },
      });

      await this.addLog(deployment.id, 'info', 'Deployment created on Netlify');

      // Poll for deployment status
      this.pollDeploymentStatus(deployment.id, netlifyDeployment.id);

      return deployment.id;
    } catch (error: unknown) {
      const err = error as { response?: { data?: unknown }; message?: string };
      throw new DeploymentError(
        `Netlify deployment failed: ${err.message}`,
        'netlify',
        'DEPLOY_FAILED',
        err.response?.data as Record<string, unknown>
      );
    }
  }

  /**
   * Get or create Netlify site
   */
  private async getOrCreateSite(name: string): Promise<{ id: string; name: string }> {
    try {
      // Try to get existing site
      const { data: sites } = await this.client.get('/sites');
      const existingSite = sites.find((s: { name: string }) => s.name === name);

      if (existingSite) {
        return {
          id: existingSite.id,
          name: existingSite.name,
        };
      }

      // Create new site
      const { data: newSite } = await this.client.post('/sites', {
        name,
      });

      return {
        id: newSite.id,
        name: newSite.name,
      };
    } catch (error: unknown) {
      const err = error as { message?: string };
      throw new DeploymentError(
        `Failed to get/create Netlify site: ${err.message}`,
        'netlify',
        'SITE_FAILED'
      );
    }
  }

  /**
   * Deploy files to Netlify
   */
  private async deployFiles(
    siteId: string,
    files: Record<string, string>
  ): Promise<NetlifyDeploymentResponse> {
    try {
      // Create a new deployment
      const { data: deployment } = await this.client.post(
        `/sites/${siteId}/deploys`,
        {
          files: Object.entries(files).reduce((acc, [path, content]) => {
            acc[path] = Buffer.from(content).toString('base64');
            return acc;
          }, {} as Record<string, string>),
        }
      );

      return deployment;
    } catch (error: unknown) {
      const err = error as { message?: string };
      throw new DeploymentError(
        `Failed to deploy files: ${err.message}`,
        'netlify',
        'DEPLOY_FILES_FAILED'
      );
    }
  }

  /**
   * Get deployment status
   */
  async getDeploymentStatus(
    netlifyDeploymentId: string
  ): Promise<NetlifyDeploymentResponse> {
    try {
      const { data } = await this.client.get(`/deploys/${netlifyDeploymentId}`);
      return data;
    } catch (error: unknown) {
      const err = error as { message?: string };
      throw new DeploymentError(
        `Failed to get Netlify deployment status: ${err.message}`,
        'netlify',
        'STATUS_FAILED'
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
    netlifyDeploymentId: string
  ): Promise<void> {
    const pollInterval = 5000; // 5 seconds
    const maxPolls = 120; // 10 minutes max
    let polls = 0;

    const poll = async () => {
      try {
        const status = await this.getDeploymentStatus(netlifyDeploymentId);

        const mappedStatus = this.mapNetlifyStatus(status.state);

        // Update deployment status
        await prisma.deployment.update({
          where: { id: deploymentId },
          data: {
            status: mappedStatus,
            url: status.url,
            deployedAt: ['ready'].includes(mappedStatus) ? new Date() : undefined,
          },
        });

        // Stop polling if deployment is complete or failed
        if (['ready', 'error'].includes(mappedStatus)) {
          return;
        }

        // Continue polling
        polls++;
        if (polls < maxPolls) {
          setTimeout(poll, pollInterval);
        } else {
          await this.addLog(deploymentId, 'warn', 'Deployment polling timeout');
        }
      } catch (error: unknown) {
        const err = error as { message?: string };
        await this.addLog(
          deploymentId,
          'error',
          `Polling error: ${err.message}`
        );
      }
    };

    // Start polling after initial delay
    setTimeout(poll, pollInterval);
  }

  /**
   * Map Netlify status to our deployment status
   */
  private mapNetlifyStatus(
    netlifyStatus: 'uploading' | 'uploaded' | 'processing' | 'ready' | 'error'
  ): 'pending' | 'building' | 'ready' | 'error' {
    const statusMap = {
      uploading: 'pending',
      uploaded: 'building',
      processing: 'building',
      ready: 'ready',
      error: 'error',
    } as const;

    return statusMap[netlifyStatus] || 'pending';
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
    message: string
  ): Promise<void> {
    await prisma.deploymentLog.create({
      data: {
        deploymentId,
        level,
        message,
        source: 'netlify',
      },
    });
  }
}
