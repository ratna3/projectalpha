import { BaseCacheService } from './base-cache.service';

export interface CompiledTemplate {
  templateId: string;
  templateName: string;
  compiledFunction: string; // Serialized function
  originalTemplate: string;
  variables: string[];
  compiledAt: number;
  version: string;
  category?: string;
}

export interface TemplateMetadata {
  name: string;
  category?: string;
  variables: string[];
  description?: string;
}

/**
 * Template Cache Service
 * Caches compiled Handlebars templates for performance
 */
export class TemplateCacheService extends BaseCacheService {
  constructor() {
    // Cache templates for 12 hours by default
    super('template', 43200);
  }

  /**
   * Cache compiled template
   */
  async cacheTemplate(
    templateId: string,
    templateName: string,
    compiledFunction: string,
    originalTemplate: string,
    variables: string[],
    version: string = '1.0.0',
    category?: string,
    ttl?: number
  ): Promise<void> {
    const template: CompiledTemplate = {
      templateId,
      templateName,
      compiledFunction,
      originalTemplate,
      variables,
      compiledAt: Date.now(),
      version,
      category
    };

    await this.set(templateId, template, ttl);
  }

  /**
   * Get cached compiled template
   */
  async getCompiledTemplate(templateId: string): Promise<CompiledTemplate | null> {
    return await this.get<CompiledTemplate>(templateId);
  }

  /**
   * Get template by name
   */
  async getTemplateByName(templateName: string): Promise<CompiledTemplate | null> {
    const keys = await this.getKeys();

    for (const key of keys) {
      const template = await this.get<CompiledTemplate>(key);
      if (template && template.templateName === templateName) {
        return template;
      }
    }

    return null;
  }

  /**
   * Get templates by category
   */
  async getTemplatesByCategory(category: string): Promise<CompiledTemplate[]> {
    const keys = await this.getKeys();
    const templates: CompiledTemplate[] = [];

    for (const key of keys) {
      const template = await this.get<CompiledTemplate>(key);
      if (template && template.category === category) {
        templates.push(template);
      }
    }

    return templates;
  }

  /**
   * Invalidate templates by category
   */
  async invalidateCategory(category: string): Promise<number> {
    const templates = await this.getTemplatesByCategory(category);
    
    for (const template of templates) {
      await this.delete(template.templateId);
    }

    return templates.length;
  }

  /**
   * Invalidate template by name
   */
  async invalidateTemplateByName(templateName: string): Promise<boolean> {
    const template = await this.getTemplateByName(templateName);
    
    if (template) {
      await this.delete(template.templateId);
      return true;
    }

    return false;
  }

  /**
   * Update template version
   */
  async updateTemplateVersion(
    templateId: string,
    newCompiledFunction: string,
    version: string
  ): Promise<void> {
    const template = await this.getCompiledTemplate(templateId);
    
    if (!template) {
      throw new Error('Template not found');
    }

    template.compiledFunction = newCompiledFunction;
    template.version = version;
    template.compiledAt = Date.now();

    await this.set(templateId, template);
  }

  /**
   * Get all template metadata (without compiled functions)
   */
  async getAllTemplateMetadata(): Promise<TemplateMetadata[]> {
    const keys = await this.getKeys();
    const metadata: TemplateMetadata[] = [];

    for (const key of keys) {
      const template = await this.get<CompiledTemplate>(key);
      if (template) {
        metadata.push({
          name: template.templateName,
          category: template.category,
          variables: template.variables,
          description: `Compiled at ${new Date(template.compiledAt).toISOString()}`
        });
      }
    }

    return metadata;
  }

  /**
   * Get template statistics
   */
  async getTemplateStats(): Promise<{
    totalTemplates: number;
    categoryBreakdown: Record<string, number>;
    avgCompilationAge: number;
    versionBreakdown: Record<string, number>;
  }> {
    const keys = await this.getKeys();
    const categoryCounts: Record<string, number> = {};
    const versionCounts: Record<string, number> = {};
    let totalAge = 0;
    const now = Date.now();

    for (const key of keys) {
      const template = await this.get<CompiledTemplate>(key);
      
      if (template) {
        if (template.category) {
          categoryCounts[template.category] = (categoryCounts[template.category] || 0) + 1;
        }
        versionCounts[template.version] = (versionCounts[template.version] || 0) + 1;
        totalAge += now - template.compiledAt;
      }
    }

    return {
      totalTemplates: keys.length,
      categoryBreakdown: categoryCounts,
      avgCompilationAge: keys.length > 0 ? totalAge / keys.length : 0,
      versionBreakdown: versionCounts
    };
  }

  /**
   * Precompile and cache templates
   */
  async precompileTemplates(
    templates: Array<{
      templateId: string;
      templateName: string;
      template: string;
      category?: string;
    }>
  ): Promise<number> {
    let cached = 0;

    for (const { templateId, templateName, template, category } of templates) {
      try {
        // In a real implementation, you would compile the template here
        // For now, we'll just cache the template string
        await this.cacheTemplate(
          templateId,
          templateName,
          template, // This would be the compiled function
          template,
          this.extractVariables(template),
          '1.0.0',
          category
        );
        cached++;
      } catch (error) {
        console.error(`Failed to precompile template ${templateName}:`, error);
      }
    }

    return cached;
  }

  /**
   * Extract variables from template
   */
  private extractVariables(template: string): string[] {
    const variablePattern = /\{\{(\w+)\}\}/g;
    const variables = new Set<string>();
    let match;

    while ((match = variablePattern.exec(template)) !== null) {
      variables.add(match[1]);
    }

    return Array.from(variables);
  }

  /**
   * Invalidate old templates
   */
  async invalidateOldTemplates(olderThanHours: number = 24): Promise<number> {
    const cutoffTime = Date.now() - (olderThanHours * 60 * 60 * 1000);
    const keys = await this.getKeys();
    let deletedCount = 0;

    for (const key of keys) {
      const template = await this.get<CompiledTemplate>(key);
      if (template && template.compiledAt < cutoffTime) {
        await this.delete(key);
        deletedCount++;
      }
    }

    return deletedCount;
  }

  /**
   * Check if template needs recompilation
   */
  async needsRecompilation(templateId: string, currentVersion: string): Promise<boolean> {
    const template = await this.getCompiledTemplate(templateId);
    
    if (!template) {
      return true;
    }

    return template.version !== currentVersion;
  }

  /**
   * Warm cache with common templates
   */
  async warmCache(
    templates: Array<{
      templateId: string;
      templateName: string;
      compiledFunction: string;
      originalTemplate: string;
      variables: string[];
      category?: string;
    }>
  ): Promise<void> {
    for (const template of templates) {
      await this.cacheTemplate(
        template.templateId,
        template.templateName,
        template.compiledFunction,
        template.originalTemplate,
        template.variables,
        '1.0.0',
        template.category
      );
    }
  }
}

// Export singleton instance
export const templateCacheService = new TemplateCacheService();
