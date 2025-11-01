/**
 * Template Service
 * 
 * Main service for template management and rendering.
 * Orchestrates TemplateManager, TemplateRenderer, and TemplateValidator.
 */

import {
  Template,
  TemplateContext,
  TemplateRenderResult,
  TemplateCategory,
  TemplateListResponse,
  TemplateValidationResult,
} from '../../types/template.types';
import { TemplateManager } from './template.manager';
import { TemplateRenderer } from './template.renderer';
import { TemplateValidator } from './template.validator';

/**
 * TemplateService class
 * 
 * High-level API for working with templates.
 */
export class TemplateService {
  private manager: TemplateManager;
  private renderer: TemplateRenderer;
  private validator: TemplateValidator;

  constructor(templatesDir?: string) {
    this.manager = new TemplateManager(templatesDir);
    this.renderer = this.manager.getRenderer();
    this.validator = new TemplateValidator();
  }

  /**
   * Initialize the template service
   */
  async initialize(): Promise<void> {
    await this.manager.initialize();
  }

  /**
   * Render a template by ID
   */
  async renderTemplate(
    templateId: string,
    context: TemplateContext,
    validate = true
  ): Promise<TemplateRenderResult> {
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
          category: TemplateCategory.COMPONENT,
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
  getTemplate(id: string): Template | undefined {
    return this.manager.getTemplate(id);
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(category: TemplateCategory): Template[] {
    return this.manager.getTemplatesByCategory(category);
  }

  /**
   * Get templates by tag
   */
  getTemplatesByTag(tag: string): Template[] {
    return this.manager.getTemplatesByTag(tag);
  }

  /**
   * Search templates
   */
  searchTemplates(query: string): Template[] {
    return this.manager.searchTemplates(query);
  }

  /**
   * List all templates
   */
  listTemplates(): TemplateListResponse {
    return this.manager.listTemplates();
  }

  /**
   * Validate a template
   */
  validateTemplate(templateId: string, context: TemplateContext): TemplateValidationResult {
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
  addTemplate(template: Template): void {
    this.manager.addTemplate(template);
  }

  /**
   * Remove a template
   */
  removeTemplate(id: string): boolean {
    return this.manager.removeTemplate(id);
  }

  /**
   * Reload all templates from disk
   */
  async reload(): Promise<void> {
    await this.manager.reload();
  }

  /**
   * Get template statistics
   */
  getStats(): {
    totalTemplates: number;
    categoryCounts: Record<TemplateCategory, number>;
    cacheSize: number;
  } {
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
  clearCache(templateId?: string): void {
    this.renderer.clearCache(templateId);
  }
}

// Export singleton instance
export const templateService = new TemplateService();
