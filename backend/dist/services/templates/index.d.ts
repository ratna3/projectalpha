/**
 * Template Service
 *
 * Main service for template management and rendering.
 * Orchestrates TemplateManager, TemplateRenderer, and TemplateValidator.
 */
import { Template, TemplateContext, TemplateRenderResult, TemplateCategory, TemplateListResponse, TemplateValidationResult } from '../../types/template.types';
/**
 * TemplateService class
 *
 * High-level API for working with templates.
 */
export declare class TemplateService {
    private manager;
    private renderer;
    private validator;
    constructor(templatesDir?: string);
    /**
     * Initialize the template service
     */
    initialize(): Promise<void>;
    /**
     * Render a template by ID
     */
    renderTemplate(templateId: string, context: TemplateContext, validate?: boolean): Promise<TemplateRenderResult>;
    /**
     * Get template by ID
     */
    getTemplate(id: string): Template | undefined;
    /**
     * Get templates by category
     */
    getTemplatesByCategory(category: TemplateCategory): Template[];
    /**
     * Get templates by tag
     */
    getTemplatesByTag(tag: string): Template[];
    /**
     * Search templates
     */
    searchTemplates(query: string): Template[];
    /**
     * List all templates
     */
    listTemplates(): TemplateListResponse;
    /**
     * Validate a template
     */
    validateTemplate(templateId: string, context: TemplateContext): TemplateValidationResult;
    /**
     * Add a template programmatically
     */
    addTemplate(template: Template): void;
    /**
     * Remove a template
     */
    removeTemplate(id: string): boolean;
    /**
     * Reload all templates from disk
     */
    reload(): Promise<void>;
    /**
     * Get template statistics
     */
    getStats(): {
        totalTemplates: number;
        categoryCounts: Record<TemplateCategory, number>;
        cacheSize: number;
    };
    /**
     * Clear template cache
     */
    clearCache(templateId?: string): void;
}
export declare const templateService: TemplateService;
//# sourceMappingURL=index.d.ts.map