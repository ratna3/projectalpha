import { PrismaClient } from '@prisma/client';
import {
  ForkProjectRequest,
  ForkProjectResponse,
  SyncForkRequest,
  ForkListResponse,
  CollaborationError,
} from '../../types/collaboration.types';

const prisma = new PrismaClient();

export class ForkService {
  /**
   * Fork a project
   */
  async forkProject(
    request: ForkProjectRequest,
    userId: string
  ): Promise<ForkProjectResponse> {
    try {
      const { projectId, name, description } = request;

      // Get original project with files
      const originalProject = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          files: true,
          versions: {
            orderBy: {
              version: 'desc',
            },
            take: 1,
          },
        },
      });

      if (!originalProject) {
        throw new CollaborationError('Project not found', 'PROJECT_NOT_FOUND', 404);
      }

      // Create forked project
      const forkedProject = await prisma.project.create({
        data: {
          name: name || `${originalProject.name} (Fork)`,
          description: description || originalProject.description,
          userId,
          status: 'draft',
        },
      });

      // Copy all files
      if (originalProject.files.length > 0) {
        await prisma.file.createMany({
          data: originalProject.files.map((file) => ({
            name: file.name,
            path: file.path,
            content: file.content,
            language: file.language,
            projectId: forkedProject.id,
          })),
        });
      }

      // Create fork relationship
      const fork = await prisma.projectFork.create({
        data: {
          originalProjectId: projectId,
          forkedProjectId: forkedProject.id,
          forkedById: userId,
        },
        include: {
          forkedProject: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
          forkedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      return {
        id: fork.id,
        originalProjectId: fork.originalProjectId,
        forkedProjectId: fork.forkedProjectId,
        forkedProject: fork.forkedProject,
        forkedBy: fork.forkedBy,
        forkedAt: fork.forkedAt,
      };
    } catch (error) {
      if (error instanceof CollaborationError) throw error;
      throw new CollaborationError('Failed to fork project', 'FORK_ERROR', 500);
    }
  }

  /**
   * List all forks of a project
   */
  async listForks(projectId: string): Promise<ForkListResponse> {
    try {
      const forks = await prisma.projectFork.findMany({
        where: { originalProjectId: projectId },
        include: {
          forkedProject: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
          forkedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          forkedAt: 'desc',
        },
      });

      return {
        forks: forks.map((fork) => ({
          id: fork.id,
          forkedProject: fork.forkedProject,
          forkedBy: fork.forkedBy,
          forkedAt: fork.forkedAt,
          lastSyncAt: fork.lastSyncAt || undefined,
          isSynced: fork.isSynced,
        })),
        total: forks.length,
      };
    } catch (error) {
      throw new CollaborationError('Failed to list forks', 'LIST_FORKS_ERROR', 500);
    }
  }

  /**
   * Sync fork with original project
   */
  async syncFork(request: SyncForkRequest, userId: string): Promise<void> {
    try {
      const { forkId } = request;

      // Get fork relationship
      const fork = await prisma.projectFork.findUnique({
        where: { id: forkId },
        include: {
          originalProject: {
            include: {
              files: true,
            },
          },
          forkedProject: true,
        },
      });

      if (!fork) {
        throw new CollaborationError('Fork not found', 'FORK_NOT_FOUND', 404);
      }

      // Verify user owns the forked project
      if (fork.forkedProject.userId !== userId) {
        throw new CollaborationError(
          'Only fork owner can sync',
          'UNAUTHORIZED_SYNC',
          403
        );
      }

      // Delete existing files in fork
      await prisma.file.deleteMany({
        where: { projectId: fork.forkedProjectId },
      });

      // Copy current files from original
      if (fork.originalProject.files.length > 0) {
        await prisma.file.createMany({
          data: fork.originalProject.files.map((file) => ({
            name: file.name,
            path: file.path,
            content: file.content,
            language: file.language,
            projectId: fork.forkedProjectId,
          })),
        });
      }

      // Update fork metadata
      await prisma.projectFork.update({
        where: { id: forkId },
        data: {
          lastSyncAt: new Date(),
          isSynced: true,
        },
      });
    } catch (error) {
      if (error instanceof CollaborationError) throw error;
      throw new CollaborationError('Failed to sync fork', 'SYNC_FORK_ERROR', 500);
    }
  }

  /**
   * Get fork details
   */
  async getFork(forkId: string): Promise<ForkProjectResponse> {
    try {
      const fork = await prisma.projectFork.findUnique({
        where: { id: forkId },
        include: {
          forkedProject: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
          forkedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!fork) {
        throw new CollaborationError('Fork not found', 'FORK_NOT_FOUND', 404);
      }

      return {
        id: fork.id,
        originalProjectId: fork.originalProjectId,
        forkedProjectId: fork.forkedProjectId,
        forkedProject: fork.forkedProject,
        forkedBy: fork.forkedBy,
        forkedAt: fork.forkedAt,
      };
    } catch (error) {
      if (error instanceof CollaborationError) throw error;
      throw new CollaborationError('Failed to get fork', 'GET_FORK_ERROR', 500);
    }
  }

  /**
   * Delete a fork relationship (does not delete the forked project)
   */
  async deleteFork(forkId: string, userId: string): Promise<void> {
    try {
      const fork = await prisma.projectFork.findUnique({
        where: { id: forkId },
        include: {
          forkedProject: true,
        },
      });

      if (!fork) {
        throw new CollaborationError('Fork not found', 'FORK_NOT_FOUND', 404);
      }

      // Verify user owns the forked project
      if (fork.forkedProject.userId !== userId) {
        throw new CollaborationError(
          'Only fork owner can delete fork relationship',
          'UNAUTHORIZED_DELETE',
          403
        );
      }

      await prisma.projectFork.delete({
        where: { id: forkId },
      });
    } catch (error) {
      if (error instanceof CollaborationError) throw error;
      throw new CollaborationError('Failed to delete fork', 'DELETE_FORK_ERROR', 500);
    }
  }

  /**
   * Check if a project is a fork
   */
  async isFork(projectId: string): Promise<boolean> {
    try {
      const fork = await prisma.projectFork.findUnique({
        where: { forkedProjectId: projectId },
      });

      return !!fork;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get original project for a fork
   */
  async getOriginalProject(projectId: string): Promise<string | null> {
    try {
      const fork = await prisma.projectFork.findUnique({
        where: { forkedProjectId: projectId },
      });

      return fork?.originalProjectId || null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Get fork statistics
   */
  async getForkStats(projectId: string): Promise<{
    totalForks: number;
    recentForks: number;
    syncedForks: number;
  }> {
    try {
      const forks = await prisma.projectFork.findMany({
        where: { originalProjectId: projectId },
      });

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentForks = forks.filter((f) => f.forkedAt >= thirtyDaysAgo);
      const syncedForks = forks.filter((f) => f.isSynced);

      return {
        totalForks: forks.length,
        recentForks: recentForks.length,
        syncedForks: syncedForks.length,
      };
    } catch (error) {
      throw new CollaborationError('Failed to get fork stats', 'GET_STATS_ERROR', 500);
    }
  }
}

export const forkService = new ForkService();
