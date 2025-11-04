import { PrismaClient } from '@prisma/client';
import {
  Operation,
  OperationType,
  TransformRequest,
  TransformResponse,
  CollaborationError,
  PresenceResponse,
  PresenceStatus,
  CursorPosition,
  UpdatePresenceRequest,
} from '../../types/collaboration.types';

const prisma = new PrismaClient();

export class CollaborationService {
  /**
   * Apply operational transformation to concurrent edits
   */
  async transformOperations(request: TransformRequest): Promise<TransformResponse> {
    try {
      const { operations, baseVersion } = request;

      // Simple operational transformation implementation
      // In production, use a library like ShareDB or Yjs
      const transformedOperations = operations.map((op) => {
        // Apply transformation logic based on operation type
        return this.transformOperation(op, baseVersion);
      });

      return {
        transformedOperations,
        newVersion: baseVersion + 1,
      };
    } catch (error) {
      throw new CollaborationError(
        'Failed to transform operations',
        'TRANSFORM_ERROR',
        500
      );
    }
  }

  /**
   * Transform a single operation
   */
  private transformOperation(operation: Operation, baseVersion: number): Operation {
    // Basic transformation logic
    // This is a simplified version - production should use a robust OT library
    switch (operation.type) {
      case OperationType.INSERT:
        return {
          ...operation,
          position: operation.position,
        };

      case OperationType.DELETE:
        return {
          ...operation,
          position: operation.position,
          length: operation.length,
        };

      case OperationType.RETAIN:
        return {
          ...operation,
          length: operation.length,
        };

      default:
        return operation;
    }
  }

  /**
   * Get all active collaborators for a project
   */
  async getActiveCollaborators(projectId: string): Promise<PresenceResponse[]> {
    try {
      const presences = await prisma.collaboratorPresence.findMany({
        where: {
          projectId,
          status: { not: PresenceStatus.OFFLINE },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          lastSeen: 'desc',
        },
      });

      return presences.map((presence) => ({
        id: presence.id,
        projectId: presence.projectId,
        userId: presence.userId,
        user: presence.user,
        status: presence.status as PresenceStatus,
        cursorPosition: presence.cursorPosition as CursorPosition | undefined,
        currentFile: presence.currentFile || undefined,
        lastSeen: presence.lastSeen,
      }));
    } catch (error) {
      throw new CollaborationError(
        'Failed to get active collaborators',
        'GET_COLLABORATORS_ERROR',
        500
      );
    }
  }

  /**
   * Update user presence
   */
  async updatePresence(request: UpdatePresenceRequest): Promise<PresenceResponse> {
    try {
      const { projectId, status, cursorPosition, currentFile } = request;

      // Get userId from request context (passed separately)
      const userId = request.projectId; // This should come from auth context

      const presence = await prisma.collaboratorPresence.upsert({
        where: {
          projectId_userId: { projectId, userId },
        },
        create: {
          projectId,
          userId,
          status: status || PresenceStatus.ONLINE,
          cursorPosition: cursorPosition || null,
          currentFile: currentFile || null,
          lastSeen: new Date(),
        },
        update: {
          status: status || undefined,
          cursorPosition: cursorPosition || undefined,
          currentFile: currentFile || undefined,
          lastSeen: new Date(),
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return {
        id: presence.id,
        projectId: presence.projectId,
        userId: presence.userId,
        user: presence.user,
        status: presence.status as PresenceStatus,
        cursorPosition: presence.cursorPosition as CursorPosition | undefined,
        currentFile: presence.currentFile || undefined,
        lastSeen: presence.lastSeen,
      };
    } catch (error) {
      throw new CollaborationError(
        'Failed to update presence',
        'UPDATE_PRESENCE_ERROR',
        500
      );
    }
  }

  /**
   * Clean up inactive presences
   */
  async cleanupInactivePresences(): Promise<void> {
    try {
      // Mark users as offline if they haven't been seen in 5 minutes
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

      await prisma.collaboratorPresence.updateMany({
        where: {
          lastSeen: {
            lt: fiveMinutesAgo,
          },
          status: { not: PresenceStatus.OFFLINE },
        },
        data: {
          status: PresenceStatus.OFFLINE,
        },
      });
    } catch (error) {
      console.error('Failed to cleanup inactive presences:', error);
    }
  }

  /**
   * Sync cursor positions for real-time collaboration
   */
  async syncCursorPosition(
    projectId: string,
    userId: string,
    fileId: string,
    position: CursorPosition
  ): Promise<void> {
    try {
      await prisma.collaboratorPresence.updateMany({
        where: { projectId, userId },
        data: {
          cursorPosition: position,
          currentFile: fileId,
          lastSeen: new Date(),
        },
      });
    } catch (error) {
      console.error('Failed to sync cursor position:', error);
    }
  }

  /**
   * Get cursor positions for all active users in a file
   */
  async getFileCursors(
    projectId: string,
    fileId: string
  ): Promise<Array<{ userId: string; position: CursorPosition; userName: string }>> {
    try {
      const presences = await prisma.collaboratorPresence.findMany({
        where: {
          projectId,
          currentFile: fileId,
          status: { not: PresenceStatus.OFFLINE },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      return presences
        .filter((p) => p.cursorPosition)
        .map((p) => ({
          userId: p.userId,
          position: p.cursorPosition as CursorPosition,
          userName: p.user.name || 'Unknown',
        }));
    } catch (error) {
      console.error('Failed to get file cursors:', error);
      return [];
    }
  }

  /**
   * Handle conflict resolution for concurrent edits
   */
  async resolveConflict(
    projectId: string,
    fileId: string,
    operations: Operation[]
  ): Promise<Operation[]> {
    try {
      // In production, this would implement a proper OT algorithm
      // For now, just return the operations as-is
      return operations;
    } catch (error) {
      throw new CollaborationError(
        'Failed to resolve conflict',
        'CONFLICT_RESOLUTION_ERROR',
        500
      );
    }
  }

  /**
   * Track file locks for exclusive editing
   */
  async lockFile(projectId: string, fileId: string, userId: string): Promise<boolean> {
    try {
      // Check if file is already locked
      const existingLock = await prisma.collaboratorPresence.findFirst({
        where: {
          projectId,
          currentFile: fileId,
          userId: { not: userId },
          status: { not: PresenceStatus.OFFLINE },
        },
      });

      if (existingLock) {
        return false; // File is locked by another user
      }

      // Set current user's presence to the file
      await prisma.collaboratorPresence.updateMany({
        where: { projectId, userId },
        data: {
          currentFile: fileId,
          lastSeen: new Date(),
        },
      });

      return true;
    } catch (error) {
      console.error('Failed to lock file:', error);
      return false;
    }
  }

  /**
   * Release file lock
   */
  async unlockFile(projectId: string, fileId: string, userId: string): Promise<void> {
    try {
      await prisma.collaboratorPresence.updateMany({
        where: {
          projectId,
          userId,
          currentFile: fileId,
        },
        data: {
          currentFile: null,
        },
      });
    } catch (error) {
      console.error('Failed to unlock file:', error);
    }
  }

  /**
   * Get collaboration statistics for a project
   */
  async getCollaborationStats(projectId: string): Promise<{
    activeUsers: number;
    totalCollaborators: number;
    activeFiles: number;
    recentActivity: number;
  }> {
    try {
      const [activeUsers, totalCollaborators, activePresences, recentActivities] =
        await Promise.all([
          prisma.collaboratorPresence.count({
            where: {
              projectId,
              status: { not: PresenceStatus.OFFLINE },
            },
          }),
          prisma.projectCollaborator.count({
            where: {
              projectId,
              leftAt: null,
            },
          }),
          prisma.collaboratorPresence.findMany({
            where: {
              projectId,
              status: { not: PresenceStatus.OFFLINE },
              currentFile: { not: null },
            },
            select: { currentFile: true },
            distinct: ['currentFile'],
          }),
          prisma.projectActivity.count({
            where: {
              projectId,
              timestamp: {
                gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
              },
            },
          }),
        ]);

      return {
        activeUsers,
        totalCollaborators,
        activeFiles: activePresences.length,
        recentActivity: recentActivities,
      };
    } catch (error) {
      throw new CollaborationError(
        'Failed to get collaboration stats',
        'GET_STATS_ERROR',
        500
      );
    }
  }
}

export const collaborationService = new CollaborationService();
