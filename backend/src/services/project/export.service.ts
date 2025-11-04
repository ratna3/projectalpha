import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';

export interface ExportOptions {
  includeVersions?: boolean;
  includeMetadata?: boolean;
}

export interface ImportOptions {
  overwrite?: boolean;
  createNew?: boolean;
}

export interface ProjectExport {
  project: {
    name: string;
    description: string | null;
    status: string;
  };
  files: Array<{
    path: string;
    content: string;
    language: string;
  }>;
  metadata?: {
    exportedAt: Date;
    exportedBy: string;
    version: string;
  };
  versions?: Array<{
    message: string;
    createdAt: Date;
    files: any[];
  }>;
}

class ExportImportService {
  /**
   * Export a project as JSON
   */
  async exportProject(
    projectId: string,
    userId: string,
    options: ExportOptions = {}
  ): Promise<ProjectExport> {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      include: {
        files: {
          select: {
            path: true,
            content: true,
            language: true,
          },
        },
        versions: options.includeVersions
          ? {
              select: {
                message: true,
                snapshot: true,
                createdAt: true,
              },
              orderBy: { createdAt: 'desc' },
            }
          : false,
      },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const exportData: ProjectExport = {
      project: {
        name: project.name,
        description: project.description,
        status: project.status,
      },
      files: project.files,
    };

    if (options.includeMetadata) {
      exportData.metadata = {
        exportedAt: new Date(),
        exportedBy: userId,
        version: '1.0.0',
      };
    }

    if (options.includeVersions && project.versions) {
      exportData.versions = project.versions.map((v: any) => ({
        message: v.message,
        createdAt: v.createdAt,
        files: JSON.parse(v.snapshot),
      }));
    }

    return exportData;
  }

  /**
   * Export project as ZIP file stream
   */
  async exportProjectAsZip(
    projectId: string,
    userId: string,
    options: ExportOptions = {}
  ): Promise<{ data: ProjectExport; filename: string }> {
    const exportData = await this.exportProject(projectId, userId, options);

    const filename = `${exportData.project.name
      .toLowerCase()
      .replace(/\s+/g, '-')}-${Date.now()}.zip`;

    return { data: exportData, filename };
  }

  /**
   * Import a project from JSON
   */
  async importProject(exportData: ProjectExport, userId: string) {
    // Create new project
    const project = await prisma.project.create({
      data: {
        name: exportData.project.name,
        description: exportData.project.description,
        status: exportData.project.status || 'draft',
        userId,
      },
    });

    // Create files
    if (exportData.files && exportData.files.length > 0) {
      await prisma.file.createMany({
        data: exportData.files.map((file) => ({
          projectId: project.id,
          name: file.path.split('/').pop() || file.path,
          path: file.path,
          content: file.content,
          language: file.language,
        })),
      });
    }

    // Import versions if included
    if (exportData.versions && exportData.versions.length > 0) {
      await prisma.projectVersion.createMany({
        data: exportData.versions.map((version) => ({
          projectId: project.id,
          message: version.message,
          snapshot: JSON.stringify(version.files),
          createdBy: userId,
          createdAt: version.createdAt,
        })),
      });
    }

    return {
      success: true,
      message: 'Project imported successfully',
      project: {
        id: project.id,
        name: project.name,
        filesCount: exportData.files.length,
      },
    };
  }

  /**
   * Import project from existing project (clone)
   */
  async cloneProject(sourceProjectId: string, newName: string, userId: string) {
    const exportData = await this.exportProject(sourceProjectId, userId, {
      includeVersions: false,
    });

    exportData.project.name = newName;
    exportData.project.status = 'draft';

    return this.importProject(exportData, userId);
  }

  /**
   * Get export metadata without full export
   */
  async getExportInfo(projectId: string, userId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      include: {
        _count: {
          select: {
            files: true,
            versions: true,
          },
        },
      },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    // Calculate approximate size
    const files = await prisma.file.findMany({
      where: { projectId },
      select: { content: true },
    });

    const totalSize = files.reduce((sum: number, file: any) => sum + file.content.length, 0);

    return {
      projectId: project.id,
      name: project.name,
      filesCount: project._count.files,
      versionsCount: project._count.versions,
      approximateSize: totalSize,
      approximateSizeFormatted: this.formatBytes(totalSize),
    };
  }

  /**
   * Helper: Format bytes to human-readable string
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }
}

export const exportImportService = new ExportImportService();
