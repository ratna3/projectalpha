/**
 * Project Types
 * Type definitions for project management
 */

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  userId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
  _count?: {
    files: number;
  };
  files?: ProjectFile[];
}

export type ProjectStatus = 'draft' | 'active' | 'archived';

export interface ProjectFile {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
  projectId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  status?: ProjectStatus;
}

export interface ProjectFilters {
  status?: ProjectStatus;
  search?: string;
}

export type ProjectSortBy = 'name' | 'createdAt' | 'updatedAt';
export type SortOrder = 'asc' | 'desc';

export interface ProjectSort {
  sortBy: ProjectSortBy;
  order: SortOrder;
}

export interface ProjectStats {
  total: number;
  draft: number;
  active: number;
  archived: number;
}
