export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'archived' | 'draft';
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

export interface File {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
  projectId: string;
}

export interface GenerateRequest {
  prompt: string;
  context?: string;
  type: 'component' | 'api' | 'schema' | 'full-app';
}

export interface GenerateResponse {
  code: string;
  files: File[];
  explanation: string;
}
