/**
 * Template Controller
 * 
 * Handles HTTP requests for template operations.
 */

import { Request, Response } from 'express';
import { templateService } from '../services/templates';
import { TemplateCategory } from '../types/template.types';

/**
 * List all available templates
 */
export const listTemplates = async (_req: Request, res: Response): Promise<void> => {
  try {
    const templates = templateService.listTemplates();
    res.json({
      success: true,
      data: templates,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to list templates',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get template by ID
 */
export const getTemplate = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const template = templateService.getTemplate(id);

    if (!template) {
      res.status(404).json({
        success: false,
        message: `Template '${id}' not found`,
      });
      return;
    }

    res.json({
      success: true,
      data: template,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get template',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get templates by category
 */
export const getTemplatesByCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { category } = req.params;
    
    if (!Object.values(TemplateCategory).includes(category as TemplateCategory)) {
      res.status(400).json({
        success: false,
        message: `Invalid category '${category}'`,
        validCategories: Object.values(TemplateCategory),
      });
      return;
    }

    const templates = templateService.getTemplatesByCategory(category as TemplateCategory);
    res.json({
      success: true,
      data: templates.map(t => t.metadata),
      count: templates.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get templates by category',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Search templates
 */
export const searchTemplates = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q } = req.query;
    
    if (!q || typeof q !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Search query is required',
      });
      return;
    }

    const templates = templateService.searchTemplates(q);
    res.json({
      success: true,
      data: templates.map(t => t.metadata),
      count: templates.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to search templates',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Render a template
 */
export const renderTemplate = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { context, validate = true } = req.body;

    if (!context || typeof context !== 'object') {
      res.status(400).json({
        success: false,
        message: 'Template context is required',
      });
      return;
    }

    const result = await templateService.renderTemplate(id, context, validate);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: 'Template rendering failed',
        errors: result.errors,
        warnings: result.warnings,
      });
      return;
    }

    res.json({
      success: true,
      data: {
        content: result.content,
        metadata: result.metadata,
      },
      warnings: result.warnings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to render template',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Validate template context
 */
export const validateTemplateContext = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { context } = req.body;

    if (!context || typeof context !== 'object') {
      res.status(400).json({
        success: false,
        message: 'Template context is required',
      });
      return;
    }

    const result = templateService.validateTemplate(id, context);

    res.json({
      success: result.valid,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to validate template context',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Get template statistics
 */
export const getTemplateStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    const stats = templateService.getStats();
    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get template statistics',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Reload templates from disk
 */
export const reloadTemplates = async (_req: Request, res: Response): Promise<void> => {
  try {
    await templateService.reload();
    res.json({
      success: true,
      message: 'Templates reloaded successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to reload templates',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
