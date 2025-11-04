import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import {
  JoinProjectEvent,
  LeaveProjectEvent,
  FileChangeEvent,
  CursorMoveEvent,
  UserPresenceEvent,
  CommentAddedEvent,
  ActivityUpdateEvent,
  CollaboratorJoinedEvent,
  PresenceStatus,
  CollaborationError,
} from '../../types/collaboration.types';

const prisma = new PrismaClient();

interface AuthenticatedSocket extends Socket {
  userId?: string;
  email?: string;
}

export class WebSocketService {
  private io: SocketIOServer | null = null;
  private connectedUsers: Map<string, Set<string>> = new Map(); // projectId -> Set<userId>

  /**
   * Initialize Socket.IO server with HTTP server
   */
  initializeServer(httpServer: HTTPServer): void {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    // Authentication middleware
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

        if (!token) {
          return next(new Error('Authentication token required'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as {
          userId: string;
          email: string;
        };

        socket.userId = decoded.userId;
        socket.email = decoded.email;

        next();
      } catch (error) {
        next(new Error('Invalid authentication token'));
      }
    });

    // Connection handler
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      console.log(`User connected: ${socket.userId}`);
      this.handleConnection(socket);
    });

    console.log('WebSocket server initialized');
  }

  /**
   * Handle new socket connection
   */
  private handleConnection(socket: AuthenticatedSocket): void {
    // Join project room
    socket.on('join_project', async (data: JoinProjectEvent) => {
      await this.handleJoinProject(socket, data);
    });

    // Leave project room
    socket.on('leave_project', async (data: LeaveProjectEvent) => {
      await this.handleLeaveProject(socket, data);
    });

    // File change event
    socket.on('file_change', async (data: FileChangeEvent) => {
      await this.handleFileChange(socket, data);
    });

    // Cursor move event
    socket.on('cursor_move', async (data: CursorMoveEvent) => {
      await this.handleCursorMove(socket, data);
    });

    // User presence event
    socket.on('user_presence', async (data: UserPresenceEvent) => {
      await this.handleUserPresence(socket, data);
    });

    // Disconnect handler
    socket.on('disconnect', async () => {
      await this.handleDisconnection(socket);
    });
  }

  /**
   * Handle user joining a project
   */
  private async handleJoinProject(
    socket: AuthenticatedSocket,
    data: JoinProjectEvent
  ): Promise<void> {
    try {
      const { projectId, userId } = data;

      // Verify user has access to project
      const hasAccess = await this.verifyProjectAccess(projectId, userId);
      if (!hasAccess) {
        socket.emit('error', { message: 'Access denied to project' });
        return;
      }

      // Join Socket.IO room
      const roomName = `project:${projectId}`;
      socket.join(roomName);

      // Track connected user
      if (!this.connectedUsers.has(projectId)) {
        this.connectedUsers.set(projectId, new Set());
      }
      this.connectedUsers.get(projectId)?.add(userId);

      // Update presence
      await prisma.collaboratorPresence.upsert({
        where: {
          projectId_userId: { projectId, userId },
        },
        create: {
          projectId,
          userId,
          status: PresenceStatus.ONLINE,
          lastSeen: new Date(),
        },
        update: {
          status: PresenceStatus.ONLINE,
          lastSeen: new Date(),
        },
      });

      // Notify other users
      socket.to(roomName).emit('user_joined', {
        projectId,
        userId,
        timestamp: new Date(),
      });

      // Send current presence to joining user
      const presences = await this.getProjectPresence(projectId);
      socket.emit('presence_list', presences);

      console.log(`User ${userId} joined project ${projectId}`);
    } catch (error) {
      console.error('Error in handleJoinProject:', error);
      socket.emit('error', { message: 'Failed to join project' });
    }
  }

  /**
   * Handle user leaving a project
   */
  private async handleLeaveProject(
    socket: AuthenticatedSocket,
    data: LeaveProjectEvent
  ): Promise<void> {
    try {
      const { projectId, userId } = data;
      const roomName = `project:${projectId}`;

      // Leave Socket.IO room
      socket.leave(roomName);

      // Remove from connected users
      this.connectedUsers.get(projectId)?.delete(userId);

      // Update presence
      await prisma.collaboratorPresence.update({
        where: {
          projectId_userId: { projectId, userId },
        },
        data: {
          status: PresenceStatus.OFFLINE,
          lastSeen: new Date(),
        },
      });

      // Notify other users
      socket.to(roomName).emit('user_left', {
        projectId,
        userId,
        timestamp: new Date(),
      });

      console.log(`User ${userId} left project ${projectId}`);
    } catch (error) {
      console.error('Error in handleLeaveProject:', error);
    }
  }

  /**
   * Handle file change event
   */
  private async handleFileChange(
    socket: AuthenticatedSocket,
    data: FileChangeEvent
  ): Promise<void> {
    try {
      const { projectId, fileId, fileName, changeType, content, userId } = data;

      // Verify user has edit permission
      const hasEditPermission = await this.verifyEditPermission(projectId, userId);
      if (!hasEditPermission) {
        socket.emit('error', { message: 'No edit permission' });
        return;
      }

      // Broadcast to other users in project
      const roomName = `project:${projectId}`;
      socket.to(roomName).emit('file_change', {
        projectId,
        fileId,
        fileName,
        changeType,
        content,
        userId,
        timestamp: new Date(),
      });

      console.log(`File ${fileName} ${changeType} in project ${projectId}`);
    } catch (error) {
      console.error('Error in handleFileChange:', error);
      socket.emit('error', { message: 'Failed to process file change' });
    }
  }

  /**
   * Handle cursor move event
   */
  private async handleCursorMove(
    socket: AuthenticatedSocket,
    data: CursorMoveEvent
  ): Promise<void> {
    try {
      const { projectId, userId, fileId, position } = data;

      // Update presence with cursor position
      await prisma.collaboratorPresence.updateMany({
        where: { projectId, userId },
        data: {
          cursorPosition: position,
          currentFile: fileId,
          lastSeen: new Date(),
        },
      });

      // Broadcast cursor position to other users
      const roomName = `project:${projectId}`;
      socket.to(roomName).emit('cursor_move', {
        projectId,
        userId,
        fileId,
        position,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error in handleCursorMove:', error);
    }
  }

  /**
   * Handle user presence update
   */
  private async handleUserPresence(
    socket: AuthenticatedSocket,
    data: UserPresenceEvent
  ): Promise<void> {
    try {
      const { projectId, userId, status, currentFile } = data;

      // Update presence
      await prisma.collaboratorPresence.updateMany({
        where: { projectId, userId },
        data: {
          status,
          currentFile,
          lastSeen: new Date(),
        },
      });

      // Broadcast presence to other users
      const roomName = `project:${projectId}`;
      socket.to(roomName).emit('user_presence', {
        projectId,
        userId,
        status,
        currentFile,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error in handleUserPresence:', error);
    }
  }

  /**
   * Handle socket disconnection
   */
  private async handleDisconnection(socket: AuthenticatedSocket): Promise<void> {
    try {
      const userId = socket.userId;
      if (!userId) return;

      // Find all projects user was in
      for (const [projectId, users] of this.connectedUsers.entries()) {
        if (users.has(userId)) {
          users.delete(userId);

          // Update presence to offline
          await prisma.collaboratorPresence.updateMany({
            where: { projectId, userId },
            data: {
              status: PresenceStatus.OFFLINE,
              lastSeen: new Date(),
            },
          });

          // Notify other users
          const roomName = `project:${projectId}`;
          socket.to(roomName).emit('user_left', {
            projectId,
            userId,
            timestamp: new Date(),
          });
        }
      }

      console.log(`User ${userId} disconnected`);
    } catch (error) {
      console.error('Error in handleDisconnection:', error);
    }
  }

  /**
   * Broadcast comment added event
   */
  broadcastCommentAdded(data: CommentAddedEvent): void {
    if (!this.io) return;

    const roomName = `project:${data.projectId}`;
    this.io.to(roomName).emit('comment_added', data);
  }

  /**
   * Broadcast activity update event
   */
  broadcastActivityUpdate(data: ActivityUpdateEvent): void {
    if (!this.io) return;

    const roomName = `project:${data.projectId}`;
    this.io.to(roomName).emit('activity_update', data);
  }

  /**
   * Broadcast collaborator joined event
   */
  broadcastCollaboratorJoined(data: CollaboratorJoinedEvent): void {
    if (!this.io) return;

    const roomName = `project:${data.projectId}`;
    this.io.to(roomName).emit('collaborator_joined', data);
  }

  /**
   * Verify if user has access to project
   */
  private async verifyProjectAccess(projectId: string, userId: string): Promise<boolean> {
    try {
      // Check if user is owner
      const project = await prisma.project.findFirst({
        where: { id: projectId, userId },
      });

      if (project) return true;

      // Check if user is collaborator
      const collaborator = await prisma.projectCollaborator.findFirst({
        where: { projectId, userId, leftAt: null },
      });

      return !!collaborator;
    } catch (error) {
      console.error('Error verifying project access:', error);
      return false;
    }
  }

  /**
   * Verify if user has edit permission
   */
  private async verifyEditPermission(projectId: string, userId: string): Promise<boolean> {
    try {
      // Check if user is owner
      const project = await prisma.project.findFirst({
        where: { id: projectId, userId },
      });

      if (project) return true;

      // Check if user is editor
      const collaborator = await prisma.projectCollaborator.findFirst({
        where: {
          projectId,
          userId,
          role: { in: ['owner', 'editor'] },
          leftAt: null,
        },
      });

      return !!collaborator;
    } catch (error) {
      console.error('Error verifying edit permission:', error);
      return false;
    }
  }

  /**
   * Get current presence for a project
   */
  private async getProjectPresence(projectId: string): Promise<any[]> {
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
      });

      return presences;
    } catch (error) {
      console.error('Error getting project presence:', error);
      return [];
    }
  }

  /**
   * Get Socket.IO server instance
   */
  getServer(): SocketIOServer | null {
    return this.io;
  }
}

export const websocketService = new WebSocketService();
