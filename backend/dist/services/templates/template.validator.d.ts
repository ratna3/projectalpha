/**
 * Template Validator
 *
 * Validates template syntax, context, and rendered output.
 */
import type { Template, TemplateContext, TemplateValidationResult } from '../../types/template.types';
/**
 * TemplateValidator class
 *
 * Validates templates and their contexts.
 */
export declare class TemplateValidator {
    /**
     * Validate template syntax
     */
    validateTemplateSyntax(template: Template): TemplateValidationResult;
    /**
     * Validate template context against metadata
     */
    validateContext(template: Template, context: TemplateContext): TemplateValidationResult;
    /**
     * Validate variable type
     */
    private validateVariableType;
    /**
     * Validate variable constraints
     */
    private validateConstraints;
    /**
     * Validate rendered output
     */
    validateRenderedOutput(content: string): TemplateValidationResult;
    /**
     * Validate all aspects of a template
     */
    validateAll(template: Template, context: TemplateContext, renderedContent?: string): TemplateValidationResult;
}
//# sourceMappingURL=template.validator.d.ts.map