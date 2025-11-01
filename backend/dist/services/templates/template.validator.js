"use strict";
/**
 * Template Validator
 *
 * Validates template syntax, context, and rendered output.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TemplateValidator = void 0;
/**
 * TemplateValidator class
 *
 * Validates templates and their contexts.
 */
class TemplateValidator {
    /**
     * Validate template syntax
     */
    validateTemplateSyntax(template) {
        const errors = [];
        const warnings = [];
        // Check for common Handlebars syntax errors
        const content = template.content;
        // Check for unmatched opening braces
        const openBraces = (content.match(/{{/g) || []).length;
        const closeBraces = (content.match(/}}/g) || []).length;
        if (openBraces !== closeBraces) {
            errors.push({
                type: 'syntax',
                message: 'Unmatched braces in template',
            });
        }
        // Check for unmatched block helpers
        const blockOpens = content.match(/{{#(\w+)/g) || [];
        const blockCloses = content.match(/{{\/(\w+)/g) || [];
        if (blockOpens.length !== blockCloses.length) {
            errors.push({
                type: 'syntax',
                message: 'Unmatched block helpers in template',
            });
        }
        // Check for each open block having corresponding close
        blockOpens.forEach(open => {
            const helperName = open.match(/{{#(\w+)/)?.[1];
            if (helperName) {
                const closePattern = new RegExp(`{{/${helperName}}}`, 'g');
                const closes = content.match(closePattern) || [];
                const opens = content.match(new RegExp(`{{#${helperName}`, 'g')) || [];
                if (opens.length !== closes.length) {
                    errors.push({
                        type: 'syntax',
                        message: `Unmatched block helper: ${helperName}`,
                    });
                }
            }
        });
        // Check for deprecated helpers (if any)
        const deprecatedHelpers = ['deprecated_helper']; // Add deprecated helpers here
        deprecatedHelpers.forEach(helper => {
            if (content.includes(`{{${helper}`)) {
                warnings.push({
                    type: 'deprecated',
                    message: `Helper '${helper}' is deprecated`,
                });
            }
        });
        return {
            valid: errors.length === 0,
            errors,
            warnings,
            missingVariables: [],
            unusedVariables: [],
        };
    }
    /**
     * Validate template context against metadata
     */
    validateContext(template, context) {
        const errors = [];
        const warnings = [];
        const missingVariables = [];
        const unusedVariables = [];
        // Check required variables
        template.metadata.variables
            .filter(v => v.required)
            .forEach(variable => {
            if (!(variable.name in context) || context[variable.name] === undefined) {
                missingVariables.push(variable.name);
                errors.push({
                    type: 'missing_variable',
                    message: `Required variable '${variable.name}' is missing`,
                    variable: variable.name,
                });
            }
        });
        // Validate variable types
        template.metadata.variables.forEach(variable => {
            const value = context[variable.name];
            if (value !== undefined) {
                const valid = this.validateVariableType(value, variable.type);
                if (!valid) {
                    errors.push({
                        type: 'validation',
                        message: `Variable '${variable.name}' has invalid type. Expected ${variable.type}`,
                        variable: variable.name,
                    });
                }
                // Validate constraints
                if (variable.validation) {
                    const constraintErrors = this.validateConstraints(variable.name, value, variable.validation);
                    errors.push(...constraintErrors);
                }
            }
        });
        // Check for unused variables
        const definedVars = new Set(template.metadata.variables.map(v => v.name));
        const templateContent = template.content;
        Object.keys(context).forEach(key => {
            if (!definedVars.has(key)) {
                // Check if used in template
                const regex = new RegExp(`{{[^}]*\\b${key}\\b[^}]*}}`, 'g');
                if (!regex.test(templateContent)) {
                    unusedVariables.push(key);
                    warnings.push({
                        type: 'unused_variable',
                        message: `Variable '${key}' is not defined in metadata and not used in template`,
                        variable: key,
                    });
                }
            }
        });
        return {
            valid: errors.length === 0,
            errors,
            warnings,
            missingVariables,
            unusedVariables,
        };
    }
    /**
     * Validate variable type
     */
    validateVariableType(value, expectedType) {
        switch (expectedType) {
            case 'string':
                return typeof value === 'string';
            case 'boolean':
                return typeof value === 'boolean';
            case 'number':
                return typeof value === 'number';
            case 'array':
                return Array.isArray(value);
            case 'object':
                return typeof value === 'object' && value !== null && !Array.isArray(value);
            default:
                return true;
        }
    }
    /**
     * Validate variable constraints
     */
    validateConstraints(name, value, validation) {
        const errors = [];
        // Pattern validation (for strings)
        if (validation.pattern && typeof value === 'string') {
            const regex = new RegExp(validation.pattern);
            if (!regex.test(value)) {
                errors.push({
                    type: 'validation',
                    message: `Variable '${name}' does not match pattern: ${validation.pattern}`,
                    variable: name,
                });
            }
        }
        // Min/max validation (for numbers and arrays)
        if (validation.min !== undefined) {
            if (typeof value === 'number' && value < validation.min) {
                errors.push({
                    type: 'validation',
                    message: `Variable '${name}' is below minimum value: ${validation.min}`,
                    variable: name,
                });
            }
            else if (Array.isArray(value) && value.length < validation.min) {
                errors.push({
                    type: 'validation',
                    message: `Variable '${name}' array length is below minimum: ${validation.min}`,
                    variable: name,
                });
            }
        }
        if (validation.max !== undefined) {
            if (typeof value === 'number' && value > validation.max) {
                errors.push({
                    type: 'validation',
                    message: `Variable '${name}' exceeds maximum value: ${validation.max}`,
                    variable: name,
                });
            }
            else if (Array.isArray(value) && value.length > validation.max) {
                errors.push({
                    type: 'validation',
                    message: `Variable '${name}' array length exceeds maximum: ${validation.max}`,
                    variable: name,
                });
            }
        }
        // Enum validation
        if (validation.enum && validation.enum.length > 0) {
            if (!validation.enum.includes(value)) {
                errors.push({
                    type: 'validation',
                    message: `Variable '${name}' must be one of: ${validation.enum.join(', ')}`,
                    variable: name,
                });
            }
        }
        return errors;
    }
    /**
     * Validate rendered output
     */
    validateRenderedOutput(content) {
        const errors = [];
        const warnings = [];
        // Check for unrendered variables (e.g., {{variableName}})
        const unrenderedVars = content.match(/{{[^}]+}}/g);
        if (unrenderedVars && unrenderedVars.length > 0) {
            unrenderedVars.forEach(match => {
                errors.push({
                    type: 'runtime',
                    message: `Unrendered variable found: ${match}`,
                });
            });
        }
        // Check for empty output
        if (content.trim().length === 0) {
            warnings.push({
                type: 'performance',
                message: 'Template rendered to empty content',
            });
        }
        // Check for excessive whitespace
        const lines = content.split('\n');
        let emptyLineCount = 0;
        lines.forEach((line, index) => {
            if (line.trim().length === 0) {
                emptyLineCount++;
            }
            else {
                if (emptyLineCount > 3) {
                    warnings.push({
                        type: 'performance',
                        message: `Excessive empty lines detected near line ${index}`,
                    });
                }
                emptyLineCount = 0;
            }
        });
        return {
            valid: errors.length === 0,
            errors,
            warnings,
            missingVariables: [],
            unusedVariables: [],
        };
    }
    /**
     * Validate all aspects of a template
     */
    validateAll(template, context, renderedContent) {
        const syntaxResult = this.validateTemplateSyntax(template);
        const contextResult = this.validateContext(template, context);
        const errors = [...syntaxResult.errors, ...contextResult.errors];
        const warnings = [...syntaxResult.warnings, ...contextResult.warnings];
        if (renderedContent) {
            const outputResult = this.validateRenderedOutput(renderedContent);
            errors.push(...outputResult.errors);
            warnings.push(...outputResult.warnings);
        }
        return {
            valid: errors.length === 0,
            errors,
            warnings,
            missingVariables: contextResult.missingVariables,
            unusedVariables: contextResult.unusedVariables,
        };
    }
}
exports.TemplateValidator = TemplateValidator;
//# sourceMappingURL=template.validator.js.map