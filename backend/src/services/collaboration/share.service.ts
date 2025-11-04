import { PrismaClient } from '@prisma/client';
import { nanoid } from 'nanoid';
import {
  CreateShareRequest,
  CreateShareResponse,
  UpdateShareRequest,
  ShareAccessRequest,
  ShareAccessResponse,
  SharePermission,
  ShareError,
} from '../../types/collaboration.types';

const prisma = new PrismaClient();

export class ShareService {
  /**
   * Create a shareable link for a project
   */
  async createShare(
    request: CreateShareRequest,
    createdById: string
  ): Promise<CreateShareResponse> {
    try {
      const { projectId, permission, expiresAt } = request;

      // Verify project exists and user has permission
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project) {
        throw new ShareError('Project not found', 'PROJECT_NOT_FOUND', 404);
      }

      // Generate unique share token
      const shareToken = nanoid(16);

      // Create share
      const share = await prisma.projectShare.create({
        data: {
          projectId,
          shareToken,
          permission: permission || SharePermission.VIEW,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          createdById,
        },
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      // Generate share URL
      const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const shareUrl = `${baseUrl}/share/${shareToken}`;

      return {
        id: share.id,
        projectId: share.projectId,
        shareToken: share.shareToken,
        permission: share.permission as SharePermission,
        expiresAt: share.expiresAt || undefined,
        createdById: share.createdById,
        createdAt: share.createdAt,
        shareUrl,
      };
    } catch (error) {
      if (error instanceof ShareError) throw error;
      throw new ShareError('Failed to create share', 'CREATE_SHARE_ERROR', 500);
    }
  }

  /**
   * Get all shares for a project
   */
  async listShares(projectId: string): Promise<CreateShareResponse[]> {
    try {
      const shares = await prisma.projectShare.findMany({
        where: { projectId },
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

      return shares.map((share) => ({
        id: share.id,
        projectId: share.projectId,
        shareToken: share.shareToken,
        permission: share.permission as SharePermission,
        expiresAt: share.expiresAt || undefined,
        createdById: share.createdById,
        createdAt: share.createdAt,
        shareUrl: `${baseUrl}/share/${share.shareToken}`,
      }));
    } catch (error) {
      throw new ShareError('Failed to list shares', 'LIST_SHARES_ERROR', 500);
    }
  }

  /**
   * Get share by token
   */
  async getShareByToken(shareToken: string): Promise<CreateShareResponse> {
    try {
      const share = await prisma.projectShare.findUnique({
        where: { shareToken },
      });

      if (!share) {
        throw new ShareError('Share not found', 'SHARE_NOT_FOUND', 404);
      }

      // Check if share has expired
      if (share.expiresAt && share.expiresAt < new Date()) {
        throw new ShareError('Share has expired', 'SHARE_EXPIRED', 403);
      }

      const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

      return {
        id: share.id,
        projectId: share.projectId,
        shareToken: share.shareToken,
        permission: share.permission as SharePermission,
        expiresAt: share.expiresAt || undefined,
        createdById: share.createdById,
        createdAt: share.createdAt,
        shareUrl: `${baseUrl}/share/${share.shareToken}`,
      };
    } catch (error) {
      if (error instanceof ShareError) throw error;
      throw new ShareError('Failed to get share', 'GET_SHARE_ERROR', 500);
    }
  }

  /**
   * Update share settings
   */
  async updateShare(
    shareId: string,
    request: UpdateShareRequest
  ): Promise<CreateShareResponse> {
    try {
      const { permission, expiresAt } = request;

      const share = await prisma.projectShare.update({
        where: { id: shareId },
        data: {
          permission: permission || undefined,
          expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        },
      });

      const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

      return {
        id: share.id,
        projectId: share.projectId,
        shareToken: share.shareToken,
        permission: share.permission as SharePermission,
        expiresAt: share.expiresAt || undefined,
        createdById: share.createdById,
        createdAt: share.createdAt,
        shareUrl: `${baseUrl}/share/${share.shareToken}`,
      };
    } catch (error) {
      throw new ShareError('Failed to update share', 'UPDATE_SHARE_ERROR', 500);
    }
  }

  /**
   * Delete a share
   */
  async deleteShare(shareId: string): Promise<void> {
    try {
      await prisma.projectShare.delete({
        where: { id: shareId },
      });
    } catch (error) {
      throw new ShareError('Failed to delete share', 'DELETE_SHARE_ERROR', 500);
    }
  }

  /**
   * Access a project via share token
   */
  async accessViaShare(request: ShareAccessRequest): Promise<ShareAccessResponse> {
    try {
      const { shareToken } = request;

      const share = await prisma.projectShare.findUnique({
        where: { shareToken },
        include: {
          project: {
            select: {
              id: true,
              name: true,
              description: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });

      if (!share) {
        throw new ShareError('Share not found', 'SHARE_NOT_FOUND', 404);
      }

      // Check if share has expired
      if (share.expiresAt && share.expiresAt < new Date()) {
        throw new ShareError('Share has expired', 'SHARE_EXPIRED', 403);
      }

      // Increment access count
      await prisma.projectShare.update({
        where: { id: share.id },
        data: {
          accessCount: {
            increment: 1,
          },
        },
      });

      return {
        id: share.id,
        projectId: share.projectId,
        permission: share.permission as SharePermission,
        project: {
          id: share.project.id,
          name: share.project.name,
          description: share.project.description || undefined,
        },
        owner: share.project.user,
      };
    } catch (error) {
      if (error instanceof ShareError) throw error;
      throw new ShareError('Failed to access share', 'ACCESS_SHARE_ERROR', 500);
    }
  }

  /**
   * Revoke all shares for a project
   */
  async revokeAllShares(projectId: string): Promise<void> {
    try {
      await prisma.projectShare.deleteMany({
        where: { projectId },
      });
    } catch (error) {
      throw new ShareError('Failed to revoke shares', 'REVOKE_SHARES_ERROR', 500);
    }
  }

  /**
   * Get share statistics
   */
  async getShareStats(projectId: string): Promise<{
    totalShares: number;
    activeShares: number;
    totalAccesses: number;
    byPermission: Record<string, number>;
  }> {
    try {
      const shares = await prisma.projectShare.findMany({
        where: { projectId },
      });

      const now = new Date();
      const activeShares = shares.filter((s) => !s.expiresAt || s.expiresAt > now);

      const totalAccesses = shares.reduce((sum, s) => sum + s.accessCount, 0);

      const byPermission = shares.reduce(
        (acc, s) => {
          acc[s.permission] = (acc[s.permission] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      );

      return {
        totalShares: shares.length,
        activeShares: activeShares.length,
        totalAccesses,
        byPermission,
      };
    } catch (error) {
      throw new ShareError('Failed to get share stats', 'GET_STATS_ERROR', 500);
    }
  }

  /**
   * Clean up expired shares
   */
  async cleanupExpiredShares(): Promise<void> {
    try {
      await prisma.projectShare.deleteMany({
        where: {
          expiresAt: {
            lt: new Date(),
          },
        },
      });
    } catch (error) {
      console.error('Failed to cleanup expired shares:', error);
    }
  }
}

export const shareService = new ShareService();
