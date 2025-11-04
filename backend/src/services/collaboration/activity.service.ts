import { PrismaClient } from '@prisma/client';
import {
  ActivityResponse,
  ActivityFeedRequest,
  ActivityFeedResponse,
  ActivityStatsResponse,
  ActivityAction,
  EntityType,
  CollaborationError,
} from '../../types/collaboration.types';

const prisma = new PrismaClient();

export class ActivityService {
  /**
   * Log a project activity
   */
  async logActivity(
    projectId: string,
    userId: string | null,
    action: ActivityAction,
    entityType?: EntityType,
    entityId?: string,
    metadata?: Record<string, unknown>
  ): Promise<ActivityResponse> {
    try {
      const activity = await prisma.projectActivity.create({
        data: {
          projectId,
          userId: userId || undefined,
          action,
          entityType: entityType || null,
          entityId: entityId || null,
          metadata: metadata || null,
        },
        include: {
          user: userId
            ? {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              }
            : false,
        },
      });

      return this.formatActivityResponse(activity);
    } catch (error) {
      throw new CollaborationError('Failed to log activity', 'LOG_ACTIVITY_ERROR', 500);
    }
  }

  /**
   * Get activity feed for a project
   */
  async getActivityFeed(request: ActivityFeedRequest): Promise<ActivityFeedResponse> {
    try {
      const { projectId, limit = 50, offset = 0, actions, userId } = request;

      const where: Record<string, unknown> = { projectId };

      if (actions && actions.length > 0) {
        where.action = { in: actions };
      }

      if (userId) {
        where.userId = userId;
      }

      const [activities, total] = await Promise.all([
        prisma.projectActivity.findMany({
          where,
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
            timestamp: 'desc',
          },
          take: limit,
          skip: offset,
        }),
        prisma.projectActivity.count({ where }),
      ]);

      return {
        activities: activities.map((activity) => this.formatActivityResponse(activity)),
        total,
        hasMore: offset + limit < total,
      };
    } catch (error) {
      throw new CollaborationError(
        'Failed to get activity feed',
        'GET_FEED_ERROR',
        500
      );
    }
  }

  /**
   * Get activity statistics for a project
   */
  async getActivityStats(projectId: string): Promise<ActivityStatsResponse> {
    try {
      const activities = await prisma.projectActivity.findMany({
        where: { projectId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      // Count by action type
      const byAction = activities.reduce(
        (acc, activity) => {
          const action = activity.action as ActivityAction;
          acc[action] = (acc[action] || 0) + 1;
          return acc;
        },
        {} as Record<ActivityAction, number>
      );

      // Count by user
      const userActivityMap = new Map<string, { userId: string; userName: string; count: number }>();

      activities.forEach((activity) => {
        if (activity.userId) {
          const existing = userActivityMap.get(activity.userId);
          if (existing) {
            existing.count++;
          } else {
            userActivityMap.set(activity.userId, {
              userId: activity.userId,
              userName: activity.user?.name || 'Unknown',
              count: 1,
            });
          }
        }
      });

      const byUser = Array.from(userActivityMap.values()).sort((a, b) => b.count - a.count);

      // Get recent activities
      const recentActivity = activities
        .slice(0, 10)
        .map((activity) => this.formatActivityResponse(activity));

      return {
        totalActivities: activities.length,
        byAction,
        byUser,
        recentActivity,
      };
    } catch (error) {
      throw new CollaborationError('Failed to get activity stats', 'GET_STATS_ERROR', 500);
    }
  }

  /**
   * Get recent activities across all user's projects
   */
  async getUserRecentActivities(userId: string, limit = 20): Promise<ActivityResponse[]> {
    try {
      // Get projects user owns or collaborates on
      const [ownedProjects, collaborations] = await Promise.all([
        prisma.project.findMany({
          where: { userId },
          select: { id: true },
        }),
        prisma.projectCollaborator.findMany({
          where: { userId, leftAt: null },
          select: { projectId: true },
        }),
      ]);

      const projectIds = [
        ...ownedProjects.map((p) => p.id),
        ...collaborations.map((c) => c.projectId),
      ];

      const activities = await prisma.projectActivity.findMany({
        where: {
          projectId: { in: projectIds },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          project: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          timestamp: 'desc',
        },
        take: limit,
      });

      return activities.map((activity) => this.formatActivityResponse(activity));
    } catch (error) {
      throw new CollaborationError(
        'Failed to get user activities',
        'GET_USER_ACTIVITIES_ERROR',
        500
      );
    }
  }

  /**
   * Delete old activities (cleanup)
   */
  async cleanupOldActivities(daysToKeep = 90): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      await prisma.projectActivity.deleteMany({
        where: {
          timestamp: {
            lt: cutoffDate,
          },
        },
      });
    } catch (error) {
      console.error('Failed to cleanup old activities:', error);
    }
  }

  /**
   * Format activity response
   */
  private formatActivityResponse(activity: Record<string, unknown>): ActivityResponse {
    return {
      id: activity.id as string,
      projectId: activity.projectId as string,
      userId: (activity.userId as string) || undefined,
      user: (activity.user as { id: string; name: string; email: string }) || undefined,
      action: activity.action as ActivityAction,
      entityType: (activity.entityType as EntityType) || undefined,
      entityId: (activity.entityId as string) || undefined,
      metadata: (activity.metadata as Record<string, unknown>) || undefined,
      timestamp: activity.timestamp as Date,
    };
  }
}

export const activityService = new ActivityService();
