import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';

export interface CreateVersionInput {
  projectId: string;
  message: string;
  files: VersionFileSnapshot[];
}

export interface VersionFileSnapshot {
  path: string;
  content: string;
  language: string;
}

export interface Version {
  id: string;
  projectId: string;
  message: string;
  files: VersionFileSnapshot[];
  createdAt: Date;
  createdBy: string;
}

class VersionControlService {
  /**
   * Create a new version snapshot
   */
  async createVersion(input: CreateVersionInput, userId: string) {
    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    // Get current files
    const currentFiles = await prisma.file.findMany({
      where: { projectId: input.projectId },
      select: {
        path: true,
        content: true,
        language: true,
      },
    });

    // Create version snapshot
    const version = await prisma.projectVersion.create({
      data: {
        projectId: input.projectId,
        message: input.message,
        snapshot: JSON.stringify(currentFiles),
        createdBy: userId,
      },
    });

    return {
      id: version.id,
      projectId: version.projectId,
      message: version.message,
      files: currentFiles,
      createdAt: version.createdAt,
      createdBy: version.createdBy,
    };
  }

  /**
   * Get all versions for a project
   */
  async getVersions(projectId: string, userId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const versions = await prisma.projectVersion.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        message: true,
        createdAt: true,
        createdBy: true,
      },
    });

    return versions;
  }

  /**
   * Get a specific version with files
   */
  async getVersion(versionId: string, userId: string) {
    const version = await prisma.projectVersion.findFirst({
      where: {
        id: versionId,
        project: { userId },
      },
    });

    if (!version) {
      throw new AppError('Version not found', 404);
    }

    return {
      id: version.id,
      projectId: version.projectId,
      message: version.message,
      files: JSON.parse(version.snapshot),
      createdAt: version.createdAt,
      createdBy: version.createdBy,
    };
  }

  /**
   * Rollback to a specific version
   */
  async rollbackToVersion(versionId: string, userId: string) {
    const version = await this.getVersion(versionId, userId);

    // Delete all current files in the project
    await prisma.file.deleteMany({
      where: { projectId: version.projectId },
    });

    // Restore files from snapshot
    const files = version.files as VersionFileSnapshot[];
    await prisma.file.createMany({
      data: files.map((file) => ({
        projectId: version.projectId,
        name: file.path.split('/').pop() || file.path,
        path: file.path,
        content: file.content,
        language: file.language,
      })),
    });

    // Create a new version to mark the rollback
    await this.createVersion(
      {
        projectId: version.projectId,
        message: `Rolled back to version: ${version.message}`,
        files,
      },
      userId
    );

    return {
      success: true,
      message: 'Successfully rolled back to version',
      versionId: version.id,
    };
  }

  /**
   * Compare two versions
   */
  async compareVersions(versionId1: string, versionId2: string, userId: string) {
    const [version1, version2] = await Promise.all([
      this.getVersion(versionId1, userId),
      this.getVersion(versionId2, userId),
    ]);

    if (version1.projectId !== version2.projectId) {
      throw new AppError('Versions must be from the same project', 400);
    }

    const files1 = version1.files as VersionFileSnapshot[];
    const files2 = version2.files as VersionFileSnapshot[];

    const fileMap1 = new Map(files1.map((f) => [f.path, f]));
    const fileMap2 = new Map(files2.map((f) => [f.path, f]));

    const allPaths = new Set([...fileMap1.keys(), ...fileMap2.keys()]);

    const changes = {
      added: [] as string[],
      removed: [] as string[],
      modified: [] as string[],
      unchanged: [] as string[],
    };

    for (const path of allPaths) {
      const file1 = fileMap1.get(path);
      const file2 = fileMap2.get(path);

      if (!file1 && file2) {
        changes.added.push(path);
      } else if (file1 && !file2) {
        changes.removed.push(path);
      } else if (file1 && file2) {
        if (file1.content !== file2.content) {
          changes.modified.push(path);
        } else {
          changes.unchanged.push(path);
        }
      }
    }

    return {
      version1: {
        id: version1.id,
        message: version1.message,
        createdAt: version1.createdAt,
      },
      version2: {
        id: version2.id,
        message: version2.message,
        createdAt: version2.createdAt,
      },
      changes,
      summary: {
        totalChanges: changes.added.length + changes.removed.length + changes.modified.length,
        filesAdded: changes.added.length,
        filesRemoved: changes.removed.length,
        filesModified: changes.modified.length,
        filesUnchanged: changes.unchanged.length,
      },
    };
  }

  /**
   * Get diff for a specific file between versions
   */
  async getFileDiff(versionId1: string, versionId2: string, filePath: string, userId: string) {
    const [version1, version2] = await Promise.all([
      this.getVersion(versionId1, userId),
      this.getVersion(versionId2, userId),
    ]);

    const files1 = version1.files as VersionFileSnapshot[];
    const files2 = version2.files as VersionFileSnapshot[];

    const file1 = files1.find((f) => f.path === filePath);
    const file2 = files2.find((f) => f.path === filePath);

    if (!file1 && !file2) {
      throw new AppError('File not found in either version', 404);
    }

    return {
      path: filePath,
      version1: file1 ? { content: file1.content, language: file1.language } : null,
      version2: file2 ? { content: file2.content, language: file2.language } : null,
      status: !file1 ? 'added' : !file2 ? 'removed' : file1.content !== file2.content ? 'modified' : 'unchanged',
    };
  }

  /**
   * Delete a version
   */
  async deleteVersion(versionId: string, userId: string) {
    const version = await prisma.projectVersion.findFirst({
      where: {
        id: versionId,
        project: { userId },
      },
    });

    if (!version) {
      throw new AppError('Version not found', 404);
    }

    await prisma.projectVersion.delete({
      where: { id: versionId },
    });

    return {
      success: true,
      message: 'Version deleted successfully',
    };
  }

  /**
   * Get version statistics
   */
  async getVersionStats(projectId: string, userId: string) {
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const versions = await prisma.projectVersion.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });

    return {
      totalVersions: versions.length,
      latestVersion: versions[0]
        ? {
            id: versions[0].id,
            message: versions[0].message,
            createdAt: versions[0].createdAt,
          }
        : null,
      oldestVersion: versions[versions.length - 1]
        ? {
            id: versions[versions.length - 1].id,
            message: versions[versions.length - 1].message,
            createdAt: versions[versions.length - 1].createdAt,
          }
        : null,
    };
  }
}

export const versionControlService = new VersionControlService();
