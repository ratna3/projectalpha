import { Request, Response } from 'express';
import {
  shareService,
  commentService,
  activityService,
  forkService,
  collaborationService,
} from '../services/collaboration';
import { PrismaClient } from '@prisma/client';
import {
  SharePermission,
  CollaboratorRole,
  ActivityAction,
  EntityType,
} from '../types/collaboration.types';

const prisma = new PrismaClient();

// ============================================
// SHARE ENDPOINTS
// ============================================

export const createShare = async (req: Request, res: Response) => {
  try {
    const { projectId, permission, expiresAt } = req.body;
    const userId = (req as unknown as { userId: string }).userId;

    const share = await shareService.createShare(
      { projectId, permission: permission as SharePermission, expiresAt },
      userId
    );

    res.status(201).json(share);
  } catch (error: unknown) {
    console.error('Create share error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create share',
    });
  }
};

export const listShares = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const shares = await shareService.listShares(projectId);
    res.json(shares);
  } catch (error: unknown) {
    console.error('List shares error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to list shares',
    });
  }
};

export const getShareByToken = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;

    const share = await shareService.getShareByToken(token);
    res.json(share);
  } catch (error: unknown) {
    console.error('Get share error:', error);
    res.status(404).json({
      error: error instanceof Error ? error.message : 'Share not found',
    });
  }
};

export const updateShare = async (req: Request, res: Response) => {
  try {
    const { shareId } = req.params;
    const { permission, expiresAt } = req.body;

    const share = await shareService.updateShare(shareId, {
      permission: permission as SharePermission | undefined,
      expiresAt,
    });

    res.json(share);
  } catch (error: unknown) {
    console.error('Update share error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update share',
    });
  }
};

export const deleteShare = async (req: Request, res: Response) => {
  try {
    const { shareId } = req.params;

    await shareService.deleteShare(shareId);
    res.status(204).send();
  } catch (error: unknown) {
    console.error('Delete share error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete share',
    });
  }
};

export const accessShare = async (req: Request, res: Response) => {
  try {
    const { token } = req.params;

    const access = await shareService.accessViaShare({ shareToken: token });
    res.json(access);
  } catch (error: unknown) {
    console.error('Access share error:', error);
    res.status(403).json({
      error: error instanceof Error ? error.message : 'Failed to access share',
    });
  }
};

// ============================================
// COLLABORATOR ENDPOINTS
// ============================================

export const addCollaborator = async (req: Request, res: Response) => {
  try {
    const { projectId, userId, role } = req.body;
    const invitedBy = (req as unknown as { userId: string }).userId;

    const collaborator = await prisma.projectCollaborator.create({
      data: {
        projectId,
        userId,
        role: role as CollaboratorRole,
        invitedBy,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        inviter: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Log activity
    await activityService.logActivity(
      projectId,
      invitedBy,
      ActivityAction.COLLABORATOR_ADDED,
      EntityType.COLLABORATOR,
      collaborator.id
    );

    res.status(201).json(collaborator);
  } catch (error: unknown) {
    console.error('Add collaborator error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to add collaborator',
    });
  }
};

export const listCollaborators = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const collaborators = await prisma.projectCollaborator.findMany({
      where: {
        projectId,
        leftAt: null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        inviter: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.json(collaborators);
  } catch (error: unknown) {
    console.error('List collaborators error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to list collaborators',
    });
  }
};

export const updateCollaborator = async (req: Request, res: Response) => {
  try {
    const { collaboratorId } = req.params;
    const { role } = req.body;

    const collaborator = await prisma.projectCollaborator.update({
      where: { id: collaboratorId },
      data: { role },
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

    res.json(collaborator);
  } catch (error: unknown) {
    console.error('Update collaborator error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update collaborator',
    });
  }
};

export const removeCollaborator = async (req: Request, res: Response) => {
  try {
    const { collaboratorId } = req.params;

    const collaborator = await prisma.projectCollaborator.update({
      where: { id: collaboratorId },
      data: { leftAt: new Date() },
    });

    // Log activity
    await activityService.logActivity(
      collaborator.projectId,
      collaborator.userId,
      ActivityAction.COLLABORATOR_REMOVED,
      EntityType.COLLABORATOR,
      collaboratorId
    );

    res.status(204).send();
  } catch (error: unknown) {
    console.error('Remove collaborator error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to remove collaborator',
    });
  }
};

export const getPresence = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const presence = await collaborationService.getActiveCollaborators(projectId);
    res.json(presence);
  } catch (error: unknown) {
    console.error('Get presence error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get presence',
    });
  }
};

// ============================================
// COMMENT ENDPOINTS
// ============================================

export const createComment = async (req: Request, res: Response) => {
  try {
    const { projectId, fileId, lineNumber, content, parentId, mentions } = req.body;
    const userId = (req as unknown as { userId: string }).userId;

    const comment = await commentService.createComment(
      { projectId, fileId, lineNumber, content, parentId, mentions },
      userId
    );

    // Log activity
    await activityService.logActivity(
      projectId,
      userId,
      ActivityAction.COMMENTED,
      EntityType.COMMENT,
      comment.id
    );

    res.status(201).json(comment);
  } catch (error: unknown) {
    console.error('Create comment error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create comment',
    });
  }
};

export const listComments = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { fileId } = req.query;

    const comments = await commentService.listComments(
      projectId,
      fileId as string | undefined
    );
    res.json(comments);
  } catch (error: unknown) {
    console.error('List comments error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to list comments',
    });
  }
};

export const getCommentThread = async (req: Request, res: Response) => {
  try {
    const { commentId } = req.params;

    const thread = await commentService.getCommentThread(commentId);
    res.json(thread);
  } catch (error: unknown) {
    console.error('Get comment thread error:', error);
    res.status(404).json({
      error: error instanceof Error ? error.message : 'Comment not found',
    });
  }
};

export const updateComment = async (req: Request, res: Response) => {
  try {
    const { commentId } = req.params;
    const { content, mentions } = req.body;
    const userId = (req as unknown as { userId: string }).userId;

    const comment = await commentService.updateComment(
      commentId,
      { content, mentions },
      userId
    );

    res.json(comment);
  } catch (error: unknown) {
    console.error('Update comment error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update comment',
    });
  }
};

export const deleteComment = async (req: Request, res: Response) => {
  try {
    const { commentId } = req.params;
    const userId = (req as unknown as { userId: string }).userId;

    await commentService.deleteComment(commentId, userId);
    res.status(204).send();
  } catch (error: unknown) {
    console.error('Delete comment error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete comment',
    });
  }
};

export const resolveComment = async (req: Request, res: Response) => {
  try {
    const { commentId } = req.params;
    const { resolved } = req.body;
    const userId = (req as unknown as { userId: string }).userId;

    const comment = await commentService.resolveComment(commentId, { resolved }, userId);

    res.json(comment);
  } catch (error: unknown) {
    console.error('Resolve comment error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to resolve comment',
    });
  }
};

// ============================================
// ACTIVITY ENDPOINTS
// ============================================

export const getActivityFeed = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { limit, offset, actions, userId } = req.query;

    const feed = await activityService.getActivityFeed({
      projectId,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
      actions: actions ? (actions as string).split(',') as ActivityAction[] : undefined,
      userId: userId as string | undefined,
    });

    res.json(feed);
  } catch (error: unknown) {
    console.error('Get activity feed error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get activity feed',
    });
  }
};

export const getActivityStats = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const stats = await activityService.getActivityStats(projectId);
    res.json(stats);
  } catch (error: unknown) {
    console.error('Get activity stats error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to get activity stats',
    });
  }
};

// ============================================
// FORK ENDPOINTS
// ============================================

export const forkProject = async (req: Request, res: Response) => {
  try {
    const { projectId, name, description } = req.body;
    const userId = (req as unknown as { userId: string }).userId;

    const fork = await forkService.forkProject({ projectId, name, description }, userId);

    // Log activity
    await activityService.logActivity(
      projectId,
      userId,
      ActivityAction.FORKED,
      EntityType.FILE,
      fork.forkedProjectId
    );

    res.status(201).json(fork);
  } catch (error: unknown) {
    console.error('Fork project error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fork project',
    });
  }
};

export const listForks = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const forks = await forkService.listForks(projectId);
    res.json(forks);
  } catch (error: unknown) {
    console.error('List forks error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to list forks',
    });
  }
};

export const syncFork = async (req: Request, res: Response) => {
  try {
    const { forkId } = req.params;
    const userId = (req as unknown as { userId: string }).userId;

    await forkService.syncFork({ forkId }, userId);
    res.status(204).send();
  } catch (error: unknown) {
    console.error('Sync fork error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to sync fork',
    });
  }
};
