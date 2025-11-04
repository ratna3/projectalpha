import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';

export interface CreateFileInput {
  name: string;
  path: string;
  content: string;
  language: string;
  projectId: string;
}

export interface UpdateFileInput {
  name?: string;
  path?: string;
  content?: string;
  language?: string;
}

export interface FileTree {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileTree[];
  fileId?: string;
  language?: string;
}

class FileService {
  /**
   * Create a new file in a project
   */
  async createFile(input: CreateFileInput, userId: string) {
    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    // Check if file already exists at this path
    const existingFile = await prisma.file.findUnique({
      where: {
        projectId_path: {
          projectId: input.projectId,
          path: input.path,
        },
      },
    });

    if (existingFile) {
      throw new AppError('File already exists at this path', 409);
    }

    // Create the file
    const file = await prisma.file.create({
      data: {
        name: input.name,
        path: input.path,
        content: input.content,
        language: input.language,
        projectId: input.projectId,
      },
    });

    return file;
  }

  /**
   * Get a file by ID with ownership verification
   */
  async getFile(fileId: string, userId: string) {
    const file = await prisma.file.findFirst({
      where: {
        id: fileId,
        project: { userId },
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            userId: true,
          },
        },
      },
    });

    if (!file) {
      throw new AppError('File not found', 404);
    }

    return file;
  }

  /**
   * Get all files in a project
   */
  async getProjectFiles(projectId: string, userId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const files = await prisma.file.findMany({
      where: { projectId },
      orderBy: { path: 'asc' },
    });

    return files;
  }

  /**
   * Update a file
   */
  async updateFile(fileId: string, input: UpdateFileInput, userId: string) {
    // Verify ownership
    const file = await this.getFile(fileId, userId);

    // If path is being updated, check for conflicts
    if (input.path && input.path !== file.path) {
      const existingFile = await prisma.file.findUnique({
        where: {
          projectId_path: {
            projectId: file.projectId,
            path: input.path,
          },
        },
      });

      if (existingFile) {
        throw new AppError('File already exists at this path', 409);
      }
    }

    const updatedFile = await prisma.file.update({
      where: { id: fileId },
      data: input,
    });

    return updatedFile;
  }

  /**
   * Delete a file
   */
  async deleteFile(fileId: string, userId: string) {
    // Verify ownership
    await this.getFile(fileId, userId);

    await prisma.file.delete({
      where: { id: fileId },
    });

    return { success: true, message: 'File deleted successfully' };
  }

  /**
   * Delete multiple files by path prefix (e.g., delete a directory)
   */
  async deleteFilesByPrefix(projectId: string, pathPrefix: string, userId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const result = await prisma.file.deleteMany({
      where: {
        projectId,
        path: {
          startsWith: pathPrefix,
        },
      },
    });

    return {
      success: true,
      message: `Deleted ${result.count} file(s)`,
      count: result.count,
    };
  }

  /**
   * Build a file tree structure from flat file list
   */
  async getFileTree(projectId: string, userId: string): Promise<FileTree[]> {
    const files = await this.getProjectFiles(projectId, userId);

    const root: FileTree[] = [];
    const map = new Map<string, FileTree>();

    // Sort files by path
    files.sort((a: any, b: any) => a.path.localeCompare(b.path));

    for (const file of files) {
      const parts = file.path.split('/').filter(Boolean);
      let currentPath = '';

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const previousPath = currentPath;
        currentPath = currentPath ? `${currentPath}/${part}` : part;

        if (!map.has(currentPath)) {
          const isFile = i === parts.length - 1;
          const node: FileTree = {
            name: part,
            path: currentPath,
            type: isFile ? 'file' : 'directory',
            ...(isFile && {
              fileId: file.id,
              language: file.language,
            }),
            ...(!isFile && { children: [] }),
          };

          map.set(currentPath, node);

          if (previousPath) {
            const parent = map.get(previousPath);
            if (parent && parent.children) {
              parent.children.push(node);
            }
          } else {
            root.push(node);
          }
        }
      }
    }

    return root;
  }

  /**
   * Batch create files (useful for project initialization)
   */
  async createFiles(files: CreateFileInput[], userId: string) {
    if (files.length === 0) {
      return [];
    }

    // Verify project ownership
    const projectId = files[0].projectId;
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    // Create all files in a transaction
    const createdFiles = await prisma.$transaction(
      files.map((file) =>
        prisma.file.create({
          data: {
            name: file.name,
            path: file.path,
            content: file.content,
            language: file.language,
            projectId: file.projectId,
          },
        })
      )
    );

    return createdFiles;
  }

  /**
   * Search files by name or content
   */
  async searchFiles(projectId: string, query: string, userId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const files = await prisma.file.findMany({
      where: {
        projectId,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { path: { contains: query, mode: 'insensitive' } },
          { content: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { path: 'asc' },
    });

    return files;
  }

  /**
   * Get file statistics for a project
   */
  async getFileStats(projectId: string, userId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const files = await prisma.file.findMany({
      where: { projectId },
      select: {
        language: true,
        content: true,
      },
    });

    const stats = {
      totalFiles: files.length,
      totalLines: 0,
      totalCharacters: 0,
      byLanguage: {} as Record<string, { files: number; lines: number; characters: number }>,
    };

    for (const file of files) {
      const lines = file.content.split('\n').length;
      const characters = file.content.length;

      stats.totalLines += lines;
      stats.totalCharacters += characters;

      if (!stats.byLanguage[file.language]) {
        stats.byLanguage[file.language] = { files: 0, lines: 0, characters: 0 };
      }

      stats.byLanguage[file.language].files++;
      stats.byLanguage[file.language].lines += lines;
      stats.byLanguage[file.language].characters += characters;
    }

    return stats;
  }
}

export const fileService = new FileService();
