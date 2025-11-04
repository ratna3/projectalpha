import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as controller from '../controllers/projectManagementController';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ============================================
// FILE OPERATIONS
// ============================================

// Create a file
router.post('/files', controller.createFile);

// Get a specific file
router.get('/files/:id', controller.getFile);

// Get all files in a project
router.get('/projects/:projectId/files', controller.getProjectFiles);

// Get file tree for a project
router.get('/projects/:projectId/files/tree', controller.getFileTree);

// Search files in a project
router.get('/projects/:projectId/files/search', controller.searchFiles);

// Get file statistics
router.get('/projects/:projectId/files/stats', controller.getFileStats);

// Update a file
router.put('/files/:id', controller.updateFile);

// Delete a file
router.delete('/files/:id', controller.deleteFile);

// ============================================
// VERSION CONTROL
// ============================================

// Create a new version
router.post('/versions', controller.createVersion);

// Get all versions for a project
router.get('/projects/:projectId/versions', controller.getVersions);

// Get a specific version
router.get('/versions/:id', controller.getVersion);

// Rollback to a version
router.post('/versions/:id/rollback', controller.rollbackToVersion);

// Compare two versions
router.get('/versions/compare/:versionId1/:versionId2', controller.compareVersions);

// ============================================
// PROJECT TEMPLATES
// ============================================

// Create a template
router.post('/templates', controller.createTemplate);

// Get all templates (with filters)
router.get('/templates', controller.getTemplates);

// Get template categories
router.get('/templates/metadata/categories', controller.getTemplateCategories);

// Get template tags
router.get('/templates/metadata/tags', controller.getTemplateTags);

// Get a specific template
router.get('/templates/:id', controller.getTemplate);

// Apply a template to a project
router.post('/templates/apply', controller.applyTemplate);

// Create a template from a project
router.post('/projects/:projectId/templates', controller.createFromProject);

// ============================================
// EXPORT/IMPORT
// ============================================

// Export project as JSON
router.get('/projects/:projectId/export', controller.exportProject);

// Export project as ZIP
router.get('/projects/:projectId/export/zip', controller.exportProjectAsZip);

// Get export info
router.get('/projects/:projectId/export/info', controller.getExportInfo);

// Import a project
router.post('/projects/import', controller.importProject);

// Clone a project
router.post('/projects/:projectId/clone', controller.cloneProject);

export default router;
