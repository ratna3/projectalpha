/**
 * Template Renderer
 * 
 * Compiles and renders Handlebars templates with custom helpers.
 */

import Handlebars from 'handlebars';
import type {
  Template,
  TemplateContext,
  TemplateRenderResult,
  TemplateError,
  TemplateWarning,
} from '../../types/template.types';

/**
 * TemplateRenderer class
 * 
 * Handles template compilation and rendering with Handlebars.
 */
export class TemplateRenderer {
  private compiledTemplates: Map<string, HandlebarsTemplateDelegate>;

  constructor() {
    this.compiledTemplates = new Map();
    this.registerHelpers();
  }

  /**
   * Register custom Handlebars helpers
   */
  private registerHelpers(): void {
    // String transformation helpers
    Handlebars.registerHelper('camelCase', (str: string) => {
      return str.replace(/[-_](\w)/g, (_, c) => c.toUpperCase());
    });

    Handlebars.registerHelper('pascalCase', (str: string) => {
      const camel = str.replace(/[-_](\w)/g, (_, c) => c.toUpperCase());
      return camel.charAt(0).toUpperCase() + camel.slice(1);
    });

    Handlebars.registerHelper('kebabCase', (str: string) => {
      return str
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .replace(/[\s_]+/g, '-')
        .toLowerCase();
    });

    Handlebars.registerHelper('snakeCase', (str: string) => {
      return str
        .replace(/([a-z])([A-Z])/g, '$1_$2')
        .replace(/[\s-]+/g, '_')
        .toLowerCase();
    });

    Handlebars.registerHelper('upperCase', (str: string) => {
      return str.toUpperCase();
    });

    Handlebars.registerHelper('lowerCase', (str: string) => {
      return str.toLowerCase();
    });

    Handlebars.registerHelper('capitalize', (str: string) => {
      return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    });

    // Pluralization helper
    Handlebars.registerHelper('pluralize', (str: string) => {
      if (str.endsWith('s')) return str + 'es';
      if (str.endsWith('y')) return str.slice(0, -1) + 'ies';
      return str + 's';
    });

    // JSON stringify helper
    Handlebars.registerHelper('json', (context: unknown) => {
      return JSON.stringify(context, null, 2);
    });

    // Conditional helpers
    Handlebars.registerHelper('eq', (a: unknown, b: unknown) => {
      return a === b;
    });

    Handlebars.registerHelper('ne', (a: unknown, b: unknown) => {
      return a !== b;
    });

    Handlebars.registerHelper('lt', (a: number, b: number) => {
      return a < b;
    });

    Handlebars.registerHelper('gt', (a: number, b: number) => {
      return a > b;
    });

    Handlebars.registerHelper('lte', (a: number, b: number) => {
      return a <= b;
    });

    Handlebars.registerHelper('gte', (a: number, b: number) => {
      return a >= b;
    });

    Handlebars.registerHelper('and', (...args: unknown[]) => {
      // Remove options object (last argument)
      const values = args.slice(0, -1);
      return values.every(Boolean);
    });

    Handlebars.registerHelper('or', (...args: unknown[]) => {
      // Remove options object (last argument)
      const values = args.slice(0, -1);
      return values.some(Boolean);
    });

    // Array helpers
    Handlebars.registerHelper('join', (arr: unknown[], separator: string) => {
      return Array.isArray(arr) ? arr.join(separator) : '';
    });

    Handlebars.registerHelper('length', (arr: unknown[]) => {
      return Array.isArray(arr) ? arr.length : 0;
    });

    // Default value helper
    Handlebars.registerHelper('default', (value: unknown, defaultValue: unknown) => {
      return value ?? defaultValue;
    });

    // Indentation helper
    Handlebars.registerHelper('indent', (str: string, spaces: number) => {
      const indent = ' '.repeat(spaces);
      return str.split('\n').map(line => indent + line).join('\n');
    });

    // Comment helper
    Handlebars.registerHelper('comment', (str: string, style: 'js' | 'html' = 'js') => {
      if (style === 'html') {
        return `<!-- ${str} -->`;
      }
      return `// ${str}`;
    });

    // Date helper
    Handlebars.registerHelper('date', (format?: string) => {
      const now = new Date();
      if (format === 'iso') {
        return now.toISOString();
      }
      if (format === 'date') {
        return now.toISOString().split('T')[0];
      }
      return now.toLocaleString();
    });

    // Type helpers for TypeScript
    Handlebars.registerHelper('tsType', (type: string, optional?: boolean) => {
      return optional ? `${type} | undefined` : type;
    });

    Handlebars.registerHelper('tsOptional', (optional?: boolean) => {
      return optional ? '?' : '';
    });
  }

  /**
   * Compile a template
   */
  compile(template: Template): HandlebarsTemplateDelegate {
    const cached = this.compiledTemplates.get(template.metadata.id);
    if (cached) {
      return cached;
    }

    try {
      const compiled = Handlebars.compile(template.content, {
        noEscape: true,
        strict: false,
      });

      // Register template-specific helpers
      if (template.helpers) {
        Object.entries(template.helpers).forEach(([name, helper]) => {
          Handlebars.registerHelper(name, helper);
        });
      }

      this.compiledTemplates.set(template.metadata.id, compiled);
      return compiled;
    } catch (error) {
      throw new Error(
        `Failed to compile template ${template.metadata.id}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`
      );
    }
  }

  /**
   * Render a template with context
   */
  render(template: Template, context: TemplateContext): TemplateRenderResult {
    const errors: TemplateError[] = [];
    const warnings: TemplateWarning[] = [];

    try {
      // Validate required variables
      const missingVars = this.checkMissingVariables(template, context);
      if (missingVars.length > 0) {
        missingVars.forEach(varName => {
          errors.push({
            type: 'missing_variable',
            message: `Required variable '${varName}' is missing`,
            variable: varName,
          });
        });
      }

      // Check for unused variables
      const unusedVars = this.checkUnusedVariables(template, context);
      if (unusedVars.length > 0) {
        unusedVars.forEach(varName => {
          warnings.push({
            type: 'unused_variable',
            message: `Variable '${varName}' is provided but not used in template`,
            variable: varName,
          });
        });
      }

      // If there are critical errors, don't render
      if (errors.length > 0) {
        return {
          success: false,
          errors,
          warnings,
          metadata: template.metadata,
        };
      }

      // Compile and render
      const compiled = this.compile(template);
      const content = compiled(context);

      return {
        success: true,
        content,
        errors: [],
        warnings,
        metadata: template.metadata,
      };
    } catch (error) {
      errors.push({
        type: 'runtime',
        message: error instanceof Error ? error.message : 'Unknown rendering error',
      });

      return {
        success: false,
        errors,
        warnings,
        metadata: template.metadata,
      };
    }
  }

  /**
   * Check for missing required variables
   */
  private checkMissingVariables(template: Template, context: TemplateContext): string[] {
    const missing: string[] = [];

    template.metadata.variables
      .filter(v => v.required)
      .forEach(variable => {
        if (!(variable.name in context) || context[variable.name] === undefined) {
          missing.push(variable.name);
        }
      });

    return missing;
  }

  /**
   * Check for unused variables
   */
  private checkUnusedVariables(template: Template, context: TemplateContext): string[] {
    const unused: string[] = [];
    const templateContent = template.content;
    const definedVars = template.metadata.variables.map(v => v.name);

    Object.keys(context).forEach(key => {
      // Check if variable is defined in metadata
      if (!definedVars.includes(key)) {
        // Check if it's used in template (even if not defined)
        const regex = new RegExp(`{{[^}]*\\b${key}\\b[^}]*}}`, 'g');
        if (!regex.test(templateContent)) {
          unused.push(key);
        }
      }
    });

    return unused;
  }

  /**
   * Clear template cache
   */
  clearCache(templateId?: string): void {
    if (templateId) {
      this.compiledTemplates.delete(templateId);
    } else {
      this.compiledTemplates.clear();
    }
  }

  /**
   * Get cache size
   */
  getCacheSize(): number {
    return this.compiledTemplates.size;
  }
}
