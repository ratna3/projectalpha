/**
 * Template Renderer
 *
 * Compiles and renders Handlebars templates with custom helpers.
 */
import type { Template, TemplateContext, TemplateRenderResult } from '../../types/template.types';
/**
 * TemplateRenderer class
 *
 * Handles template compilation and rendering with Handlebars.
 */
export declare class TemplateRenderer {
    private compiledTemplates;
    constructor();
    /**
     * Register custom Handlebars helpers
     */
    private registerHelpers;
    /**
     * Compile a template
     */
    compile(template: Template): HandlebarsTemplateDelegate;
    /**
     * Render a template with context
     */
    render(template: Template, context: TemplateContext): TemplateRenderResult;
    /**
     * Check for missing required variables
     */
    private checkMissingVariables;
    /**
     * Check for unused variables
     */
    private checkUnusedVariables;
    /**
     * Clear template cache
     */
    clearCache(templateId?: string): void;
    /**
     * Get cache size
     */
    getCacheSize(): number;
}
//# sourceMappingURL=template.renderer.d.ts.map