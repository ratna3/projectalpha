import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  fileService,
  versionControlService,
  projectTemplateService,
  exportImportService,
} from '../services/project';
import { AppError } from '../middleware/errorHandler';

// ============================================
// FILE OPERATIONS
// ============================================

export const createFile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const file = await fileService.createFile(req.body, req.user!.id);
    res.status(201).json({
      success: true,
      data: file,
    });
  } catch (error) {
    next(error);
  }
};

export const getFile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const file = await fileService.getFile(req.params.id, req.user!.id);
    res.json({
      success: true,
      data: file,
    });
  } catch (error) {
    next(error);
  }
};

export const getProjectFiles = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const files = await fileService.getProjectFiles(req.params.projectId, req.user!.id);
    res.json({
      success: true,
      data: files,
    });
  } catch (error) {
    next(error);
  }
};

export const getFileTree = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const tree = await fileService.getFileTree(req.params.projectId, req.user!.id);
    res.json({
      success: true,
      data: tree,
    });
  } catch (error) {
    next(error);
  }
};

export const updateFile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const file = await fileService.updateFile(req.params.id, req.body, req.user!.id);
    res.json({
      success: true,
      data: file,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteFile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await fileService.deleteFile(req.params.id, req.user!.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const searchFiles = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      throw new AppError('Search query is required', 400);
    }

    const files = await fileService.searchFiles(projectId, q, req.user!.id);
    res.json({
      success: true,
      data: files,
    });
  } catch (error) {
    next(error);
  }
};

export const getFileStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = await fileService.getFileStats(req.params.projectId, req.user!.id);
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// VERSION CONTROL
// ============================================

export const createVersion = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const version = await versionControlService.createVersion(req.body, req.user!.id);
    res.status(201).json({
      success: true,
      data: version,
    });
  } catch (error) {
    next(error);
  }
};

export const getVersions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const versions = await versionControlService.getVersions(
      req.params.projectId,
      req.user!.id
    );
    res.json({
      success: true,
      data: versions,
    });
  } catch (error) {
    next(error);
  }
};

export const getVersion = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const version = await versionControlService.getVersion(req.params.id, req.user!.id);
    res.json({
      success: true,
      data: version,
    });
  } catch (error) {
    next(error);
  }
};

export const rollbackToVersion = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await versionControlService.rollbackToVersion(req.params.id, req.user!.id);
    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const compareVersions = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { versionId1, versionId2 } = req.params;
    const comparison = await versionControlService.compareVersions(
      versionId1,
      versionId2,
      req.user!.id
    );
    res.json({
      success: true,
      data: comparison,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// PROJECT TEMPLATES
// ============================================

export const createTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const template = await projectTemplateService.createTemplate(req.body, req.user?.id);
    res.status(201).json({
      success: true,
      data: template,
    });
  } catch (error) {
    next(error);
  }
};

export const getTemplates = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { category, tags, isPublic, search } = req.query;

    const templates = await projectTemplateService.getTemplates({
      category: category as string,
      tags: tags ? (typeof tags === 'string' ? [tags] : tags as string[]) : undefined,
      isPublic: isPublic ? isPublic === 'true' : undefined,
      search: search as string,
    });

    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    next(error);
  }
};

export const getTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const template = await projectTemplateService.getTemplate(req.params.id);
    res.json({
      success: true,
      data: template,
    });
  } catch (error) {
    next(error);
  }
};

export const applyTemplate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await projectTemplateService.applyTemplate(req.body, req.user!.id);
    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const createFromProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const template = await projectTemplateService.createFromProject(
      projectId,
      req.body,
      req.user!.id
    );
    res.status(201).json({
      success: true,
      data: template,
    });
  } catch (error) {
    next(error);
  }
};

export const getTemplateCategories = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const categories = await projectTemplateService.getCategories();
    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

export const getTemplateTags = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const tags = await projectTemplateService.getTags();
    res.json({
      success: true,
      data: tags,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// EXPORT/IMPORT
// ============================================

export const exportProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const { includeVersions, includeMetadata } = req.query;

    const exportData = await exportImportService.exportProject(projectId, req.user!.id, {
      includeVersions: includeVersions === 'true',
      includeMetadata: includeMetadata === 'true',
    });

    res.json({
      success: true,
      data: exportData,
    });
  } catch (error) {
    next(error);
  }
};

export const exportProjectAsZip = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const { includeVersions, includeMetadata } = req.query;

    const { data, filename } = await exportImportService.exportProjectAsZip(
      projectId,
      req.user!.id,
      {
        includeVersions: includeVersions === 'true',
        includeMetadata: includeMetadata === 'true',
      }
    );

    res.json({
      success: true,
      data,
      filename,
    });
  } catch (error) {
    next(error);
  }
};

export const importProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await exportImportService.importProject(req.body, req.user!.id);
    res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const cloneProject = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.params;
    const { name } = req.body;

    if (!name) {
      throw new AppError('Project name is required', 400);
    }

    const result = await exportImportService.cloneProject(projectId, name, req.user!.id);
    res.status(201).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getExportInfo = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const info = await exportImportService.getExportInfo(req.params.projectId, req.user!.id);
    res.json({
      success: true,
      data: info,
    });
  } catch (error) {
    next(error);
  }
};
