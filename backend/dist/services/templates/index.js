"use strict";
/**
 * Template Service
 *
 * Main service for template management and rendering.
 * Orchestrates TemplateManager, TemplateRenderer, and TemplateValidator.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateService = exports.TemplateService = void 0;
const template_types_1 = require("../../types/template.types");
const template_manager_1 = require("./template.manager");
const template_validator_1 = require("./template.validator");
/**
 * TemplateService class
 *
 * High-level API for working with templates.
 */
class TemplateService {
    constructor(templatesDir) {
        this.manager = new template_manager_1.TemplateManager(templatesDir);
        this.renderer = this.manager.getRenderer();
        this.validator = new template_validator_1.TemplateValidator();
    }
    /**
     * Initialize the template service
     */
    async initialize() {
        await this.manager.initialize();
    }
    /**
     * Render a template by ID
     */
    async renderTemplate(templateId, context, validate = true) {
        const template = this.manager.getTemplate(templateId);
        if (!template) {
            return {
                success: false,
                errors: [
                    {
                        type: 'validation',
                        message: `Template '${templateId}' not found`,
                    },
                ],
                warnings: [],
                metadata: {
                    id: templateId,
                    name: 'Unknown',
                    description: '',
                    category: template_types_1.TemplateCategory.COMPONENT,
                    tags: [],
                    version: '0.0.0',
                    variables: [],
                },
            };
        }
        // Validate context if requested
        if (validate) {
            const validation = this.validator.validateContext(template, context);
            if (!validation.valid) {
                return {
                    success: false,
                    errors: validation.errors,
                    warnings: validation.warnings,
                    metadata: template.metadata,
                };
            }
        }
        // Render template
        const result = this.renderer.render(template, context);
        // Validate rendered output if successful
        if (result.success && result.content && validate) {
            const outputValidation = this.validator.validateRenderedOutput(result.content);
            result.warnings = [...(result.warnings || []), ...outputValidation.warnings];
            if (!outputValidation.valid) {
                result.errors = [...(result.errors || []), ...outputValidation.errors];
                result.success = false;
            }
        }
        return result;
    }
    /**
     * Get template by ID
     */
    getTemplate(id) {
        return this.manager.getTemplate(id);
    }
    /**
     * Get templates by category
     */
    getTemplatesByCategory(category) {
        return this.manager.getTemplatesByCategory(category);
    }
    /**
     * Get templates by tag
     */
    getTemplatesByTag(tag) {
        return this.manager.getTemplatesByTag(tag);
    }
    /**
     * Search templates
     */
    searchTemplates(query) {
        return this.manager.searchTemplates(query);
    }
    /**
     * List all templates
     */
    listTemplates() {
        return this.manager.listTemplates();
    }
    /**
     * Validate a template
     */
    validateTemplate(templateId, context) {
        const template = this.manager.getTemplate(templateId);
        if (!template) {
            return {
                valid: false,
                errors: [
                    {
                        type: 'validation',
                        message: `Template '${templateId}' not found`,
                    },
                ],
                warnings: [],
                missingVariables: [],
                unusedVariables: [],
            };
        }
        return this.validator.validateAll(template, context);
    }
    /**
     * Add a template programmatically
     */
    addTemplate(template) {
        this.manager.addTemplate(template);
    }
    /**
     * Remove a template
     */
    removeTemplate(id) {
        return this.manager.removeTemplate(id);
    }
    /**
     * Reload all templates from disk
     */
    async reload() {
        await this.manager.reload();
    }
    /**
     * Get template statistics
     */
    getStats() {
        const list = this.manager.listTemplates();
        return {
            totalTemplates: list.total,
            categoryCounts: list.categories,
            cacheSize: this.renderer.getCacheSize(),
        };
    }
    /**
     * Clear template cache
     */
    clearCache(templateId) {
        this.renderer.clearCache(templateId);
    }
}
exports.TemplateService = TemplateService;
// Export singleton instance
exports.templateService = new TemplateService();
//# sourceMappingURL=index.js.map