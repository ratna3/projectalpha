/**
 * Phase 5.3: Deployment Integration Types
 * 
 * Type definitions for deployment services, providers, and configurations
 */

// ============================================
// Deployment Providers
// ============================================

export type DeploymentProvider = 'vercel' | 'netlify' | 'railway' | 'docker';

export type DeploymentStatus = 
  | 'pending' 
  | 'building' 
  | 'ready' 
  | 'error' 
  | 'canceled';

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export type Framework = 
  | 'nextjs' 
  | 'vite' 
  | 'react' 
  | 'express' 
  | 'nestjs' 
  | 'static';

// ============================================
// Deployment Request/Response Types
// ============================================

export interface DeploymentRequest {
  projectId: string;
  provider: DeploymentProvider;
  branch?: string;
  envVars?: Record<string, string>;
  buildCommand?: string;
  outputDir?: string;
  framework?: Framework;
}

export interface DeploymentResponse {
  id: string;
  projectId: string;
  provider: DeploymentProvider;
  status: DeploymentStatus;
  url?: string;
  previewUrl?: string;
  buildTime?: number;
  deployedAt?: Date;
  createdAt: Date;
}

export interface DeploymentDetails extends DeploymentResponse {
  branch: string;
  commitHash?: string;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
  logs?: DeploymentLogEntry[];
  environments?: EnvironmentVariable[];
}

export interface DeploymentLogEntry {
  id: string;
  timestamp: Date;
  level: LogLevel;
  message: string;
  source?: string;
}

export interface EnvironmentVariable {
  key: string;
  value: string;
  isSecret: boolean;
}

// ============================================
// Vercel Types
// ============================================

export interface VercelDeploymentRequest {
  projectId: string;
  name: string;
  files: Array<{
    file: string;
    data: string;
  }>;
  target?: 'production' | 'preview';
  envVars?: Record<string, string>;
  buildCommand?: string;
  framework?: string;
}

export interface VercelDeploymentResponse {
  id: string;
  url: string;
  deploymentUrl: string;
  readyState: 'QUEUED' | 'BUILDING' | 'READY' | 'ERROR' | 'CANCELED';
  createdAt: number;
  buildingAt?: number;
  ready?: number;
}

export interface VercelProject {
  id: string;
  name: string;
  framework?: string;
  link?: {
    type: 'github';
    repo: string;
    org?: string;
  };
}

export interface VercelTeam {
  id: string;
  slug: string;
  name: string;
}

export interface VercelDomain {
  name: string;
  verified: boolean;
  verification?: Array<{
    type: string;
    domain: string;
    value: string;
    reason: string;
  }>;
}

// ============================================
// GitHub Types
// ============================================

export interface GitHubConnectionRequest {
  accessToken: string;
  username?: string;
}

export interface GitHubRepositoryRequest {
  projectId: string;
  name: string;
  description?: string;
  isPrivate?: boolean;
  autoInit?: boolean;
}

export interface GitHubPushRequest {
  projectId: string;
  repositoryId: string;
  files: Array<{
    path: string;
    content: string;
  }>;
  commitMessage: string;
  branch?: string;
}

export interface GitHubRepository {
  id: string;
  name: string;
  fullName: string;
  description?: string;
  url: string;
  htmlUrl: string;
  defaultBranch: string;
  private: boolean;
}

export interface GitHubWebhookRequest {
  repositoryId: string;
  events: string[];
  secret: string;
}

export interface GitHubCommit {
  sha: string;
  message: string;
  author: {
    name: string;
    email: string;
    date: string;
  };
  url: string;
}

// ============================================
// Docker Types
// ============================================

export interface DockerExportRequest {
  projectId: string;
  framework: Framework;
  nodeVersion?: string;
  includeCompose?: boolean;
}

export interface DockerfileConfig {
  baseImage: string;
  workDir: string;
  nodeVersion: string;
  installCommand: string;
  buildCommand?: string;
  startCommand: string;
  exposedPort: number;
  envVars?: Record<string, string>;
}

export interface DockerComposeConfig {
  version: string;
  services: Record<string, DockerServiceConfig>;
  networks?: Record<string, unknown>;
  volumes?: Record<string, unknown>;
}

export interface DockerServiceConfig {
  build?: {
    context: string;
    dockerfile: string;
  };
  image?: string;
  ports?: string[];
  environment?: Record<string, string>;
  volumes?: string[];
  depends_on?: string[];
  restart?: string;
}

export interface DockerExportResult {
  dockerfile: string;
  dockerignore: string;
  dockerCompose?: string;
  buildScript: string;
  readme: string;
}

// ============================================
// Railway Types
// ============================================

export interface RailwayDeploymentRequest {
  projectId: string;
  name: string;
  repo?: string;
  branch?: string;
  envVars?: Record<string, string>;
  startCommand?: string;
}

export interface RailwayDeploymentResponse {
  id: string;
  projectId: string;
  serviceId: string;
  url?: string;
  status: string;
  createdAt: string;
}

export interface RailwayProject {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface RailwayService {
  id: string;
  name: string;
  projectId: string;
  source?: {
    repo: string;
    branch: string;
  };
}

// ============================================
// Netlify Types
// ============================================

export interface NetlifyDeploymentRequest {
  projectId: string;
  name: string;
  files: Record<string, string>; // path -> content
  buildCommand?: string;
  publishDir?: string;
  envVars?: Record<string, string>;
}

export interface NetlifyDeploymentResponse {
  id: string;
  site_id: string;
  url: string;
  deploy_url: string;
  state: 'uploading' | 'uploaded' | 'processing' | 'ready' | 'error';
  created_at: string;
  updated_at: string;
}

export interface NetlifySite {
  id: string;
  name: string;
  url: string;
  ssl_url: string;
  admin_url: string;
  screenshot_url?: string;
  created_at: string;
}

export interface NetlifyBuildHook {
  id: string;
  title: string;
  url: string;
  site_id: string;
  branch?: string;
}

// ============================================
// Deployment Configuration
// ============================================

export interface DeploymentConfigInput {
  projectId: string;
  provider: DeploymentProvider;
  framework?: Framework;
  buildCommand?: string;
  outputDir?: string;
  installCommand?: string;
  nodeVersion?: string;
  envVars?: Record<string, string>;
  config?: Record<string, unknown>;
}

export interface DeploymentConfigResponse {
  id: string;
  projectId: string;
  provider: DeploymentProvider;
  framework?: Framework;
  buildCommand: string;
  outputDir: string;
  installCommand: string;
  nodeVersion: string;
  envVars?: Record<string, string>;
  config?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================
// Deployment Statistics
// ============================================

export interface DeploymentStatistics {
  total: number;
  byProvider: Record<DeploymentProvider, number>;
  byStatus: Record<DeploymentStatus, number>;
  averageBuildTime: number;
  successRate: number;
  recentDeployments: DeploymentResponse[];
}

// ============================================
// Error Types
// ============================================

export class DeploymentError extends Error {
  constructor(
    message: string,
    public provider: DeploymentProvider,
    public code?: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'DeploymentError';
  }
}

export class GitHubError extends Error {
  constructor(
    message: string,
    public code?: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'GitHubError';
  }
}
