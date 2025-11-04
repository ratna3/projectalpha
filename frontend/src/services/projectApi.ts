/**
 * Project API Service
 * API calls for project management
 */

import { api } from '../lib/api';
import type { 
  Project, 
  CreateProjectInput, 
  UpdateProjectInput 
} from '../types/project.types';

interface APIResponse<T> {
  success: boolean;
  data: T;
}

/**
 * Fetch all projects for the authenticated user
 */
export const fetchProjects = async (): Promise<Project[]> => {
  const response = await api.get<APIResponse<Project[]>>('/api/projects');
  return response.data;
};

/**
 * Fetch a single project by ID
 */
export const fetchProject = async (id: string): Promise<Project> => {
  const response = await api.get<APIResponse<Project>>(`/api/projects/${id}`);
  return response.data;
};

/**
 * Create a new project
 */
export const createProject = async (input: CreateProjectInput): Promise<Project> => {
  const response = await api.post<APIResponse<Project>>('/api/projects', input);
  return response.data;
};

/**
 * Update an existing project
 */
export const updateProject = async (
  id: string, 
  input: UpdateProjectInput
): Promise<Project> => {
  const response = await api.put<APIResponse<Project>>(`/api/projects/${id}`, input);
  return response.data;
};

/**
 * Delete a project
 */
export const deleteProject = async (id: string): Promise<void> => {
  await api.delete<APIResponse<null>>(`/api/projects/${id}`);
};

/**
 * Export project as ZIP
 */
export const exportProject = async (id: string): Promise<Blob> => {
  const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const response = await fetch(`${API_BASE_URL}/api/projects/${id}/export`);
  
  if (!response.ok) {
    throw new Error('Failed to export project');
  }
  
  return response.blob();
};
