import { PrismaClient } from '@prisma/client';
import {
  CreateCommentRequest,
  UpdateCommentRequest,
  ResolveCommentRequest,
  CommentResponse,
  CommentError,
} from '../../types/collaboration.types';

const prisma = new PrismaClient();

export class CommentService {
  /**
   * Create a new comment
   */
  async createComment(
    request: CreateCommentRequest,
    authorId: string
  ): Promise<CommentResponse> {
    try {
      const { projectId, fileId, lineNumber, content, parentId, mentions } = request;

      // Verify project exists
      const project = await prisma.project.findUnique({
        where: { id: projectId },
      });

      if (!project) {
        throw new CommentError('Project not found', 'PROJECT_NOT_FOUND', 404);
      }

      // If parent comment specified, verify it exists
      if (parentId) {
        const parentComment = await prisma.comment.findUnique({
          where: { id: parentId },
        });

        if (!parentComment) {
          throw new CommentError('Parent comment not found', 'PARENT_NOT_FOUND', 404);
        }
      }

      // Create comment
      const comment = await prisma.comment.create({
        data: {
          projectId,
          fileId: fileId || null,
          lineNumber: lineNumber || null,
          content,
          authorId,
          parentId: parentId || null,
          mentions: mentions || [],
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return this.formatCommentResponse(comment);
    } catch (error) {
      if (error instanceof CommentError) throw error;
      throw new CommentError('Failed to create comment', 'CREATE_COMMENT_ERROR', 500);
    }
  }

  /**
   * Get all comments for a project
   */
  async listComments(projectId: string, fileId?: string): Promise<CommentResponse[]> {
    try {
      const where: Record<string, unknown> = {
        projectId,
        parentId: null, // Only get top-level comments
      };

      if (fileId) {
        where.fileId = fileId;
      }

      const comments = await prisma.comment.findMany({
        where,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          resolvedBy: {
            select: {
              id: true,
              name: true,
            },
          },
          replies: {
            include: {
              author: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              resolvedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return comments.map((comment) => this.formatCommentResponse(comment));
    } catch (error) {
      throw new CommentError('Failed to list comments', 'LIST_COMMENTS_ERROR', 500);
    }
  }

  /**
   * Get a comment thread (comment and all its replies)
   */
  async getCommentThread(commentId: string): Promise<CommentResponse> {
    try {
      const comment = await prisma.comment.findUnique({
        where: { id: commentId },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          resolvedBy: {
            select: {
              id: true,
              name: true,
            },
          },
          replies: {
            include: {
              author: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              resolvedBy: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
      });

      if (!comment) {
        throw new CommentError('Comment not found', 'COMMENT_NOT_FOUND', 404);
      }

      return this.formatCommentResponse(comment);
    } catch (error) {
      if (error instanceof CommentError) throw error;
      throw new CommentError('Failed to get comment thread', 'GET_THREAD_ERROR', 500);
    }
  }

  /**
   * Update a comment
   */
  async updateComment(
    commentId: string,
    request: UpdateCommentRequest,
    userId: string
  ): Promise<CommentResponse> {
    try {
      const { content, mentions } = request;

      // Verify comment exists and user is author
      const existingComment = await prisma.comment.findUnique({
        where: { id: commentId },
      });

      if (!existingComment) {
        throw new CommentError('Comment not found', 'COMMENT_NOT_FOUND', 404);
      }

      if (existingComment.authorId !== userId) {
        throw new CommentError(
          'Only author can update comment',
          'UNAUTHORIZED_UPDATE',
          403
        );
      }

      const comment = await prisma.comment.update({
        where: { id: commentId },
        data: {
          content,
          mentions: mentions || undefined,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          resolvedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      return this.formatCommentResponse(comment);
    } catch (error) {
      if (error instanceof CommentError) throw error;
      throw new CommentError('Failed to update comment', 'UPDATE_COMMENT_ERROR', 500);
    }
  }

  /**
   * Delete a comment
   */
  async deleteComment(commentId: string, userId: string): Promise<void> {
    try {
      // Verify comment exists and user is author
      const comment = await prisma.comment.findUnique({
        where: { id: commentId },
      });

      if (!comment) {
        throw new CommentError('Comment not found', 'COMMENT_NOT_FOUND', 404);
      }

      if (comment.authorId !== userId) {
        throw new CommentError(
          'Only author can delete comment',
          'UNAUTHORIZED_DELETE',
          403
        );
      }

      // Delete comment and all replies (cascade)
      await prisma.comment.delete({
        where: { id: commentId },
      });
    } catch (error) {
      if (error instanceof CommentError) throw error;
      throw new CommentError('Failed to delete comment', 'DELETE_COMMENT_ERROR', 500);
    }
  }

  /**
   * Resolve/unresolve a comment
   */
  async resolveComment(
    commentId: string,
    request: ResolveCommentRequest,
    userId: string
  ): Promise<CommentResponse> {
    try {
      const { resolved } = request;

      const comment = await prisma.comment.update({
        where: { id: commentId },
        data: {
          resolved,
          resolvedById: resolved ? userId : null,
          resolvedAt: resolved ? new Date() : null,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          resolvedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      return this.formatCommentResponse(comment);
    } catch (error) {
      throw new CommentError('Failed to resolve comment', 'RESOLVE_COMMENT_ERROR', 500);
    }
  }

  /**
   * Get comments by file and line
   */
  async getCommentsByLine(
    projectId: string,
    fileId: string,
    lineNumber: number
  ): Promise<CommentResponse[]> {
    try {
      const comments = await prisma.comment.findMany({
        where: {
          projectId,
          fileId,
          lineNumber,
          parentId: null,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          resolvedBy: {
            select: {
              id: true,
              name: true,
            },
          },
          replies: {
            include: {
              author: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return comments.map((comment) => this.formatCommentResponse(comment));
    } catch (error) {
      throw new CommentError(
        'Failed to get comments by line',
        'GET_LINE_COMMENTS_ERROR',
        500
      );
    }
  }

  /**
   * Get mentions for a user
   */
  async getUserMentions(userId: string): Promise<CommentResponse[]> {
    try {
      const comments = await prisma.comment.findMany({
        where: {
          mentions: {
            has: userId,
          },
        },
        include: {
          author: {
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
          createdAt: 'desc',
        },
        take: 50,
      });

      return comments.map((comment) => this.formatCommentResponse(comment));
    } catch (error) {
      throw new CommentError('Failed to get user mentions', 'GET_MENTIONS_ERROR', 500);
    }
  }

  /**
   * Format comment response with proper typing
   */
  private formatCommentResponse(comment: Record<string, unknown>): CommentResponse {
    return {
      id: comment.id as string,
      projectId: comment.projectId as string,
      fileId: (comment.fileId as string) || undefined,
      lineNumber: (comment.lineNumber as number) || undefined,
      content: comment.content as string,
      authorId: comment.authorId as string,
      author: comment.author as { id: string; name: string; email: string },
      parentId: (comment.parentId as string) || undefined,
      resolved: comment.resolved as boolean,
      resolvedBy: (comment.resolvedBy as { id: string; name: string }) || undefined,
      resolvedAt: (comment.resolvedAt as Date) || undefined,
      mentions: (comment.mentions as string[]) || [],
      createdAt: comment.createdAt as Date,
      updatedAt: comment.updatedAt as Date,
      replies: (comment.replies as Record<string, unknown>[])?.map((reply) =>
        this.formatCommentResponse(reply)
      ),
    };
  }
}

export const commentService = new CommentService();
