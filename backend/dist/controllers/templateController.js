"use strict";
/**
 * Template Controller
 *
 * Handles HTTP requests for template operations.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.reloadTemplates = exports.getTemplateStats = exports.validateTemplateContext = exports.renderTemplate = exports.searchTemplates = exports.getTemplatesByCategory = exports.getTemplate = exports.listTemplates = void 0;
const templates_1 = require("../services/templates");
const template_types_1 = require("../types/template.types");
/**
 * List all available templates
 */
const listTemplates = async (_req, res) => {
    try {
        const templates = templates_1.templateService.listTemplates();
        res.json({
            success: true,
            data: templates,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to list templates',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.listTemplates = listTemplates;
/**
 * Get template by ID
 */
const getTemplate = async (req, res) => {
    try {
        const { id } = req.params;
        const template = templates_1.templateService.getTemplate(id);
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
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to get template',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.getTemplate = getTemplate;
/**
 * Get templates by category
 */
const getTemplatesByCategory = async (req, res) => {
    try {
        const { category } = req.params;
        if (!Object.values(template_types_1.TemplateCategory).includes(category)) {
            res.status(400).json({
                success: false,
                message: `Invalid category '${category}'`,
                validCategories: Object.values(template_types_1.TemplateCategory),
            });
            return;
        }
        const templates = templates_1.templateService.getTemplatesByCategory(category);
        res.json({
            success: true,
            data: templates.map(t => t.metadata),
            count: templates.length,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to get templates by category',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.getTemplatesByCategory = getTemplatesByCategory;
/**
 * Search templates
 */
const searchTemplates = async (req, res) => {
    try {
        const { q } = req.query;
        if (!q || typeof q !== 'string') {
            res.status(400).json({
                success: false,
                message: 'Search query is required',
            });
            return;
        }
        const templates = templates_1.templateService.searchTemplates(q);
        res.json({
            success: true,
            data: templates.map(t => t.metadata),
            count: templates.length,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to search templates',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.searchTemplates = searchTemplates;
/**
 * Render a template
 */
const renderTemplate = async (req, res) => {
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
        const result = await templates_1.templateService.renderTemplate(id, context, validate);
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
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to render template',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.renderTemplate = renderTemplate;
/**
 * Validate template context
 */
const validateTemplateContext = async (req, res) => {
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
        const result = templates_1.templateService.validateTemplate(id, context);
        res.json({
            success: result.valid,
            data: result,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to validate template context',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.validateTemplateContext = validateTemplateContext;
/**
 * Get template statistics
 */
const getTemplateStats = async (_req, res) => {
    try {
        const stats = templates_1.templateService.getStats();
        res.json({
            success: true,
            data: stats,
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to get template statistics',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.getTemplateStats = getTemplateStats;
/**
 * Reload templates from disk
 */
const reloadTemplates = async (_req, res) => {
    try {
        await templates_1.templateService.reload();
        res.json({
            success: true,
            message: 'Templates reloaded successfully',
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: 'Failed to reload templates',
            error: error instanceof Error ? error.message : 'Unknown error',
        });
    }
};
exports.reloadTemplates = reloadTemplates;
//# sourceMappingURL=templateController.js.map