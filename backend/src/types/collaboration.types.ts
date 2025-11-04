// ============================================
// PHASE 5.4: COLLABORATION TYPES
// ============================================

// ============================================
// ENUMS
// ============================================

export enum SharePermission {
  VIEW = 'view',
  COMMENT = 'comment',
  EDIT = 'edit',
}

export enum CollaboratorRole {
  OWNER = 'owner',
  EDITOR = 'editor',
  VIEWER = 'viewer',
}

export enum PresenceStatus {
  ONLINE = 'online',
  AWAY = 'away',
  IDLE = 'idle',
  OFFLINE = 'offline',
}

export enum ActivityAction {
  CREATED = 'created',
  UPDATED = 'updated',
  DELETED = 'deleted',
  COMMENTED = 'commented',
  SHARED = 'shared',
  FORKED = 'forked',
  DEPLOYED = 'deployed',
  FILE_CREATED = 'file_created',
  FILE_UPDATED = 'file_updated',
  FILE_DELETED = 'file_deleted',
  COLLABORATOR_ADDED = 'collaborator_added',
  COLLABORATOR_REMOVED = 'collaborator_removed',
}

export enum EntityType {
  FILE = 'file',
  FOLDER = 'folder',
  COMMENT = 'comment',
  DEPLOYMENT = 'deployment',
  SHARE = 'share',
  COLLABORATOR = 'collaborator',
}

// ============================================
// PROJECT SHARE TYPES
// ============================================

export interface CreateShareRequest {
  projectId: string;
  permission: SharePermission;
  expiresAt?: Date | string;
}

export interface CreateShareResponse {
  id: string;
  projectId: string;
  shareToken: string;
  permission: SharePermission;
  expiresAt?: Date;
  createdById: string;
  createdAt: Date;
  shareUrl: string;
}

export interface UpdateShareRequest {
  permission?: SharePermission;
  expiresAt?: Date | string;
}

export interface ShareAccessRequest {
  shareToken: string;
}

export interface ShareAccessResponse {
  id: string;
  projectId: string;
  permission: SharePermission;
  project: {
    id: string;
    name: string;
    description?: string;
  };
  owner: {
    id: string;
    name: string;
    email: string;
  };
}

// ============================================
// COLLABORATOR TYPES
// ============================================

export interface AddCollaboratorRequest {
  projectId: string;
  userId: string;
  role: CollaboratorRole;
}

export interface UpdateCollaboratorRequest {
  role: CollaboratorRole;
}

export interface CollaboratorResponse {
  id: string;
  projectId: string;
  userId: string;
  role: CollaboratorRole;
  joinedAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
  };
  invitedBy?: {
    id: string;
    name: string;
  };
}

// ============================================
// COMMENT TYPES
// ============================================

export interface CreateCommentRequest {
  projectId: string;
  fileId?: string;
  lineNumber?: number;
  content: string;
  parentId?: string;
  mentions?: string[];
}

export interface UpdateCommentRequest {
  content: string;
  mentions?: string[];
}

export interface ResolveCommentRequest {
  resolved: boolean;
}

export interface CommentResponse {
  id: string;
  projectId: string;
  fileId?: string;
  lineNumber?: number;
  content: string;
  authorId: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
  parentId?: string;
  resolved: boolean;
  resolvedBy?: {
    id: string;
    name: string;
  };
  resolvedAt?: Date;
  mentions: string[];
  createdAt: Date;
  updatedAt: Date;
  replies?: CommentResponse[];
}

// ============================================
// ACTIVITY TYPES
// ============================================

export interface ActivityResponse {
  id: string;
  projectId: string;
  userId?: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
  action: ActivityAction;
  entityType?: EntityType;
  entityId?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

export interface ActivityFeedRequest {
  projectId: string;
  limit?: number;
  offset?: number;
  actions?: ActivityAction[];
  userId?: string;
}

export interface ActivityFeedResponse {
  activities: ActivityResponse[];
  total: number;
  hasMore: boolean;
}

export interface ActivityStatsResponse {
  totalActivities: number;
  byAction: Record<ActivityAction, number>;
  byUser: Array<{
    userId: string;
    userName: string;
    count: number;
  }>;
  recentActivity: ActivityResponse[];
}

// ============================================
// FORK TYPES
// ============================================

export interface ForkProjectRequest {
  projectId: string;
  name?: string;
  description?: string;
}

export interface ForkProjectResponse {
  id: string;
  originalProjectId: string;
  forkedProjectId: string;
  forkedProject: {
    id: string;
    name: string;
    description?: string;
  };
  forkedBy: {
    id: string;
    name: string;
  };
  forkedAt: Date;
}

export interface SyncForkRequest {
  forkId: string;
}

export interface ForkListResponse {
  forks: Array<{
    id: string;
    forkedProject: {
      id: string;
      name: string;
      description?: string;
    };
    forkedBy: {
      id: string;
      name: string;
    };
    forkedAt: Date;
    lastSyncAt?: Date;
    isSynced: boolean;
  }>;
  total: number;
}

// ============================================
// PRESENCE TYPES
// ============================================

export interface CursorPosition {
  line: number;
  column: number;
}

export interface UpdatePresenceRequest {
  projectId: string;
  status?: PresenceStatus;
  cursorPosition?: CursorPosition;
  currentFile?: string;
}

export interface PresenceResponse {
  id: string;
  projectId: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  status: PresenceStatus;
  cursorPosition?: CursorPosition;
  currentFile?: string;
  lastSeen: Date;
}

// ============================================
// WEBSOCKET EVENT TYPES
// ============================================

export interface WebSocketEvent<T = any> {
  type: string;
  payload: T;
  userId: string;
  timestamp: Date;
}

export interface JoinProjectEvent {
  projectId: string;
  userId: string;
}

export interface LeaveProjectEvent {
  projectId: string;
  userId: string;
}

export interface FileChangeEvent {
  projectId: string;
  fileId: string;
  fileName: string;
  changeType: 'created' | 'updated' | 'deleted';
  content?: string;
  userId: string;
}

export interface CursorMoveEvent {
  projectId: string;
  userId: string;
  fileId: string;
  position: CursorPosition;
}

export interface UserPresenceEvent {
  projectId: string;
  userId: string;
  status: PresenceStatus;
  currentFile?: string;
}

export interface CommentAddedEvent {
  projectId: string;
  comment: CommentResponse;
}

export interface ActivityUpdateEvent {
  projectId: string;
  activity: ActivityResponse;
}

export interface CollaboratorJoinedEvent {
  projectId: string;
  collaborator: CollaboratorResponse;
}

// ============================================
// OPERATIONAL TRANSFORMATION TYPES
// ============================================

export enum OperationType {
  INSERT = 'insert',
  DELETE = 'delete',
  RETAIN = 'retain',
}

export interface Operation {
  type: OperationType;
  position?: number;
  content?: string;
  length?: number;
}

export interface TransformRequest {
  operations: Operation[];
  baseVersion: number;
}

export interface TransformResponse {
  transformedOperations: Operation[];
  newVersion: number;
}

// ============================================
// ERROR TYPES
// ============================================

export class CollaborationError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'CollaborationError';
  }
}

export class ShareError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'ShareError';
  }
}

export class CommentError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'CommentError';
  }
}
