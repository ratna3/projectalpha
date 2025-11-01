"use strict";
/**
 * Template Renderer
 *
 * Compiles and renders Handlebars templates with custom helpers.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TemplateRenderer = void 0;
const handlebars_1 = __importDefault(require("handlebars"));
/**
 * TemplateRenderer class
 *
 * Handles template compilation and rendering with Handlebars.
 */
class TemplateRenderer {
    constructor() {
        this.compiledTemplates = new Map();
        this.registerHelpers();
    }
    /**
     * Register custom Handlebars helpers
     */
    registerHelpers() {
        // String transformation helpers
        handlebars_1.default.registerHelper('camelCase', (str) => {
            return str.replace(/[-_](\w)/g, (_, c) => c.toUpperCase());
        });
        handlebars_1.default.registerHelper('pascalCase', (str) => {
            const camel = str.replace(/[-_](\w)/g, (_, c) => c.toUpperCase());
            return camel.charAt(0).toUpperCase() + camel.slice(1);
        });
        handlebars_1.default.registerHelper('kebabCase', (str) => {
            return str
                .replace(/([a-z])([A-Z])/g, '$1-$2')
                .replace(/[\s_]+/g, '-')
                .toLowerCase();
        });
        handlebars_1.default.registerHelper('snakeCase', (str) => {
            return str
                .replace(/([a-z])([A-Z])/g, '$1_$2')
                .replace(/[\s-]+/g, '_')
                .toLowerCase();
        });
        handlebars_1.default.registerHelper('upperCase', (str) => {
            return str.toUpperCase();
        });
        handlebars_1.default.registerHelper('lowerCase', (str) => {
            return str.toLowerCase();
        });
        handlebars_1.default.registerHelper('capitalize', (str) => {
            return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
        });
        // Pluralization helper
        handlebars_1.default.registerHelper('pluralize', (str) => {
            if (str.endsWith('s'))
                return str + 'es';
            if (str.endsWith('y'))
                return str.slice(0, -1) + 'ies';
            return str + 's';
        });
        // JSON stringify helper
        handlebars_1.default.registerHelper('json', (context) => {
            return JSON.stringify(context, null, 2);
        });
        // Conditional helpers
        handlebars_1.default.registerHelper('eq', (a, b) => {
            return a === b;
        });
        handlebars_1.default.registerHelper('ne', (a, b) => {
            return a !== b;
        });
        handlebars_1.default.registerHelper('lt', (a, b) => {
            return a < b;
        });
        handlebars_1.default.registerHelper('gt', (a, b) => {
            return a > b;
        });
        handlebars_1.default.registerHelper('lte', (a, b) => {
            return a <= b;
        });
        handlebars_1.default.registerHelper('gte', (a, b) => {
            return a >= b;
        });
        handlebars_1.default.registerHelper('and', (...args) => {
            // Remove options object (last argument)
            const values = args.slice(0, -1);
            return values.every(Boolean);
        });
        handlebars_1.default.registerHelper('or', (...args) => {
            // Remove options object (last argument)
            const values = args.slice(0, -1);
            return values.some(Boolean);
        });
        // Array helpers
        handlebars_1.default.registerHelper('join', (arr, separator) => {
            return Array.isArray(arr) ? arr.join(separator) : '';
        });
        handlebars_1.default.registerHelper('length', (arr) => {
            return Array.isArray(arr) ? arr.length : 0;
        });
        // Default value helper
        handlebars_1.default.registerHelper('default', (value, defaultValue) => {
            return value ?? defaultValue;
        });
        // Indentation helper
        handlebars_1.default.registerHelper('indent', (str, spaces) => {
            const indent = ' '.repeat(spaces);
            return str.split('\n').map(line => indent + line).join('\n');
        });
        // Comment helper
        handlebars_1.default.registerHelper('comment', (str, style = 'js') => {
            if (style === 'html') {
                return `<!-- ${str} -->`;
            }
            return `// ${str}`;
        });
        // Date helper
        handlebars_1.default.registerHelper('date', (format) => {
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
        handlebars_1.default.registerHelper('tsType', (type, optional) => {
            return optional ? `${type} | undefined` : type;
        });
        handlebars_1.default.registerHelper('tsOptional', (optional) => {
            return optional ? '?' : '';
        });
    }
    /**
     * Compile a template
     */
    compile(template) {
        const cached = this.compiledTemplates.get(template.metadata.id);
        if (cached) {
            return cached;
        }
        try {
            const compiled = handlebars_1.default.compile(template.content, {
                noEscape: true,
                strict: false,
            });
            // Register template-specific helpers
            if (template.helpers) {
                Object.entries(template.helpers).forEach(([name, helper]) => {
                    handlebars_1.default.registerHelper(name, helper);
                });
            }
            this.compiledTemplates.set(template.metadata.id, compiled);
            return compiled;
        }
        catch (error) {
            throw new Error(`Failed to compile template ${template.metadata.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Render a template with context
     */
    render(template, context) {
        const errors = [];
        const warnings = [];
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
        }
        catch (error) {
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
    checkMissingVariables(template, context) {
        const missing = [];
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
    checkUnusedVariables(template, context) {
        const unused = [];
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
    clearCache(templateId) {
        if (templateId) {
            this.compiledTemplates.delete(templateId);
        }
        else {
            this.compiledTemplates.clear();
        }
    }
    /**
     * Get cache size
     */
    getCacheSize() {
        return this.compiledTemplates.size;
    }
}
exports.TemplateRenderer = TemplateRenderer;
//# sourceMappingURL=template.renderer.js.map