/**
 * Phase 5.3: GitHub Integration Service
 * 
 * Handles GitHub repository operations and code synchronization
 */

import { Octokit } from '@octokit/rest';
import { prisma } from '../../config/database';
import {
  GitHubError,
  GitHubRepository,
  GitHubCommit,
} from '../../types/deployment.types';
import crypto from 'crypto';

export class GitHubIntegrationService {
  private octokit: Octokit;
  private token: string;

  constructor(token?: string) {
    this.token = token || process.env.GITHUB_TOKEN || '';
    
    if (!this.token) {
      throw new GitHubError('GitHub token not provided', 'MISSING_TOKEN');
    }

    this.octokit = new Octokit({
      auth: this.token,
    });
  }

  /**
   * Connect GitHub account and store credentials
   */
  async connectAccount(
    userId: string,
    accessToken: string
  ): Promise<{ username: string; email: string }> {
    try {
      // Validate token by getting user info
      const tempOctokit = new Octokit({ auth: accessToken });
      const { data: user } = await tempOctokit.users.getAuthenticated();

      return {
        username: user.login,
        email: user.email || '',
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to connect GitHub account: ${err.message}`,
        'AUTH_FAILED',
        err.status
      );
    }
  }

  /**
   * Create a new GitHub repository
   */
  async createRepository(
    projectId: string,
    userId: string,
    options: {
      name: string;
      description?: string;
      isPrivate?: boolean;
      autoInit?: boolean;
    }
  ): Promise<string> {
    try {
      // Create repository on GitHub
      const { data: repo } = await this.octokit.repos.createForAuthenticatedUser({
        name: options.name,
        description: options.description,
        private: options.isPrivate ?? true,
        auto_init: options.autoInit ?? true,
      });

      // Store repository info in database
      const githubRepo = await prisma.gitHubRepository.create({
        data: {
          projectId,
          userId,
          repoName: repo.name,
          owner: repo.owner.login,
          repoUrl: repo.git_url,
          defaultBranch: repo.default_branch,
          isPrivate: repo.private,
          accessToken: this.encryptToken(this.token),
        },
      });

      return githubRepo.id;
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to create GitHub repository: ${err.message}`,
        'CREATE_REPO_FAILED',
        err.status
      );
    }
  }

  /**
   * Push files to GitHub repository
   */
  async pushFiles(
    repositoryId: string,
    files: Array<{ path: string; content: string }>,
    commitMessage: string,
    branch?: string
  ): Promise<GitHubCommit> {
    try {
      // Get repository info
      const repo = await prisma.gitHubRepository.findUnique({
        where: { id: repositoryId },
      });

      if (!repo) {
        throw new GitHubError('Repository not found', 'REPO_NOT_FOUND');
      }

      const targetBranch = branch || repo.defaultBranch;

      // Get current commit SHA
      const { data: ref } = await this.octokit.git.getRef({
        owner: repo.owner,
        repo: repo.repoName,
        ref: `heads/${targetBranch}`,
      });

      const currentCommitSha = ref.object.sha;

      // Get current tree
      const { data: currentCommit } = await this.octokit.git.getCommit({
        owner: repo.owner,
        repo: repo.repoName,
        commit_sha: currentCommitSha,
      });

      const currentTreeSha = currentCommit.tree.sha;

      // Create blobs for all files
      const blobs = await Promise.all(
        files.map(async (file) => {
          const { data: blob } = await this.octokit.git.createBlob({
            owner: repo.owner,
            repo: repo.repoName,
            content: Buffer.from(file.content).toString('base64'),
            encoding: 'base64',
          });

          return {
            path: file.path,
            mode: '100644' as const,
            type: 'blob' as const,
            sha: blob.sha,
          };
        })
      );

      // Create new tree
      const { data: newTree } = await this.octokit.git.createTree({
        owner: repo.owner,
        repo: repo.repoName,
        tree: blobs,
        base_tree: currentTreeSha,
      });

      // Create commit
      const { data: user } = await this.octokit.users.getAuthenticated();
      
      const { data: newCommit } = await this.octokit.git.createCommit({
        owner: repo.owner,
        repo: repo.repoName,
        message: commitMessage,
        tree: newTree.sha,
        parents: [currentCommitSha],
        author: {
          name: user.name || user.login,
          email: user.email || `${user.login}@users.noreply.github.com`,
        },
      });

      // Update reference
      await this.octokit.git.updateRef({
        owner: repo.owner,
        repo: repo.repoName,
        ref: `heads/${targetBranch}`,
        sha: newCommit.sha,
      });

      // Update last sync time
      await prisma.gitHubRepository.update({
        where: { id: repositoryId },
        data: { lastSyncAt: new Date() },
      });

      return {
        sha: newCommit.sha,
        message: newCommit.message,
        author: {
          name: newCommit.author.name,
          email: newCommit.author.email,
          date: newCommit.author.date,
        },
        url: newCommit.url,
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to push files to GitHub: ${err.message}`,
        'PUSH_FAILED',
        err.status
      );
    }
  }

  /**
   * List user's GitHub repositories
   */
  async listRepositories(
    type: 'all' | 'owner' | 'member' = 'owner'
  ): Promise<GitHubRepository[]> {
    try {
      const { data: repos } = await this.octokit.repos.listForAuthenticatedUser({
        type,
        sort: 'updated',
        per_page: 100,
      });

      return repos.map(repo => ({
        id: repo.id.toString(),
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description || undefined,
        url: repo.git_url,
        htmlUrl: repo.html_url,
        defaultBranch: repo.default_branch,
        private: repo.private,
      }));
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to list repositories: ${err.message}`,
        'LIST_REPOS_FAILED',
        err.status
      );
    }
  }

  /**
   * Setup webhook for repository
   */
  async setupWebhook(
    repositoryId: string,
    webhookUrl: string,
    events: string[] = ['push', 'pull_request']
  ): Promise<{ id: number; url: string }> {
    try {
      const repo = await prisma.gitHubRepository.findUnique({
        where: { id: repositoryId },
      });

      if (!repo) {
        throw new GitHubError('Repository not found', 'REPO_NOT_FOUND');
      }

      // Generate webhook secret
      const secret = crypto.randomBytes(32).toString('hex');

      // Create webhook
      const { data: webhook } = await this.octokit.repos.createWebhook({
        owner: repo.owner,
        repo: repo.repoName,
        config: {
          url: webhookUrl,
          content_type: 'json',
          secret: secret,
        },
        events,
        active: true,
      });

      // Update repository with webhook info
      await prisma.gitHubRepository.update({
        where: { id: repositoryId },
        data: {
          webhookUrl,
          webhookSecret: secret,
        },
      });

      return {
        id: webhook.id,
        url: webhook.url,
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to setup webhook: ${err.message}`,
        'WEBHOOK_FAILED',
        err.status
      );
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): boolean {
    const hmac = crypto.createHmac('sha256', secret);
    const digest = 'sha256=' + hmac.update(payload).digest('hex');
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(digest)
    );
  }

  /**
   * Get repository details
   */
  async getRepository(
    owner: string,
    repo: string
  ): Promise<GitHubRepository> {
    try {
      const { data } = await this.octokit.repos.get({
        owner,
        repo,
      });

      return {
        id: data.id.toString(),
        name: data.name,
        fullName: data.full_name,
        description: data.description || undefined,
        url: data.git_url,
        htmlUrl: data.html_url,
        defaultBranch: data.default_branch,
        private: data.private,
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to get repository: ${err.message}`,
        'GET_REPO_FAILED',
        err.status
      );
    }
  }

  /**
   * Delete webhook
   */
  async deleteWebhook(
    repositoryId: string,
    webhookId: number
  ): Promise<void> {
    try {
      const repo = await prisma.gitHubRepository.findUnique({
        where: { id: repositoryId },
      });

      if (!repo) {
        throw new GitHubError('Repository not found', 'REPO_NOT_FOUND');
      }

      await this.octokit.repos.deleteWebhook({
        owner: repo.owner,
        repo: repo.repoName,
        hook_id: webhookId,
      });

      // Clear webhook info
      await prisma.gitHubRepository.update({
        where: { id: repositoryId },
        data: {
          webhookUrl: null,
          webhookSecret: null,
        },
      });
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to delete webhook: ${err.message}`,
        'DELETE_WEBHOOK_FAILED',
        err.status
      );
    }
  }

  /**
   * Disconnect GitHub repository
   */
  async disconnectRepository(repositoryId: string): Promise<void> {
    try {
      await prisma.gitHubRepository.delete({
        where: { id: repositoryId },
      });
    } catch (error: unknown) {
      const err = error as { message?: string };
      throw new GitHubError(
        `Failed to disconnect repository: ${err.message}`,
        'DISCONNECT_FAILED'
      );
    }
  }

  /**
   * Get latest commit for branch
   */
  async getLatestCommit(
    repositoryId: string,
    branch?: string
  ): Promise<GitHubCommit> {
    try {
      const repo = await prisma.gitHubRepository.findUnique({
        where: { id: repositoryId },
      });

      if (!repo) {
        throw new GitHubError('Repository not found', 'REPO_NOT_FOUND');
      }

      const targetBranch = branch || repo.defaultBranch;

      const { data: commits } = await this.octokit.repos.listCommits({
        owner: repo.owner,
        repo: repo.repoName,
        sha: targetBranch,
        per_page: 1,
      });

      if (commits.length === 0) {
        throw new GitHubError('No commits found', 'NO_COMMITS');
      }

      const commit = commits[0];

      return {
        sha: commit.sha,
        message: commit.commit.message,
        author: {
          name: commit.commit.author?.name || '',
          email: commit.commit.author?.email || '',
          date: commit.commit.author?.date || '',
        },
        url: commit.html_url,
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new GitHubError(
        `Failed to get latest commit: ${err.message}`,
        'GET_COMMIT_FAILED',
        err.status
      );
    }
  }

  // ============================================
  // Private Helper Methods
  // ============================================

  /**
   * Encrypt GitHub token for storage
   */
  private encryptToken(token: string): string {
    const algorithm = 'aes-256-cbc';
    const key = crypto.scryptSync(
      process.env.ENCRYPTION_KEY || 'default-key',
      'salt',
      32
    );
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(token, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    return iv.toString('hex') + ':' + encrypted;
  }

  /**
   * Decrypt GitHub token
   */
  private decryptToken(encryptedToken: string): string {
    const algorithm = 'aes-256-cbc';
    const key = crypto.scryptSync(
      process.env.ENCRYPTION_KEY || 'default-key',
      'salt',
      32
    );
    
    const parts = encryptedToken.split(':');
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }
}
