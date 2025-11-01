import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Project } from '../types';

// Mock API functions (to be replaced with real API calls)
const fetchProjects = async (): Promise<Project[]> => {
  // TODO: Replace with actual API call
  return [];
};

const createProject = async (data: Partial<Project>): Promise<Project> => {
  // TODO: Replace with actual API call
  return data as Project;
};

// Custom hooks
export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}
