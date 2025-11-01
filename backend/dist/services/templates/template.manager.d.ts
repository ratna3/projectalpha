/**
 * Template Manager
 *
 * Manages loading, caching, and retrieving templates.
 */
import { Template, TemplateCategory, TemplateListResponse } from '../../types/template.types';
import { TemplateRenderer } from './template.renderer';
/**
 * TemplateManager class
 *
 * Handles template loading, caching, and retrieval.
 */
export declare class TemplateManager {
    private templates;
    private templatesByCategory;
    private renderer;
    private templatesDir;
    constructor(templatesDir?: string);
    /**
     * Initialize template manager by loading all templates
     */
    initialize(): Promise<void>;
    /**
     * Load all templates from the templates directory
     */
    private loadAllTemplates;
    /**
     * Load a single template file
     */
    private loadTemplate;
    /**
     * Extract metadata from template comments
     *
     * Metadata format in template:
     * {{!--
     * @name: Template Name
     * @description: Template description
     * @tags: tag1, tag2, tag3
     * @version: 1.0.0
     * @variables:
     *   - name: variableName
     *     type: string
     *     description: Variable description
     *     required: true
     * --}}
     */
    private extractMetadata;
    /**
     * Strip metadata comments from template content
     */
    private stripMetadata;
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
     * List all templates with metadata
     */
    listTemplates(): TemplateListResponse;
    /**
     * Get template renderer
     */
    getRenderer(): TemplateRenderer;
    /**
     * Reload templates from disk
     */
    reload(): Promise<void>;
    /**
     * Add template programmatically
     */
    addTemplate(template: Template): void;
    /**
     * Remove template
     */
    removeTemplate(id: string): boolean;
    /**
     * Check if template exists
     */
    hasTemplate(id: string): boolean;
    /**
     * Get total number of templates
     */
    getTemplateCount(): number;
}
//# sourceMappingURL=template.manager.d.ts.map