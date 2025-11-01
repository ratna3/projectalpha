/**
 * Code Fixer
 * Auto-fixes common code issues and formats code
 */
import { FixSuggestion, ValidationError } from '../../types/validation.types';
export declare class CodeFixer {
    /**
     * Format code with Prettier
     */
    formatCode(code: string, language: string): Promise<string>;
    /**
     * Get Prettier parser for language
     */
    private getParser;
    /**
     * Generate fix suggestions from validation errors
     */
    generateFixSuggestions(errors: ValidationError[]): FixSuggestion[];
    /**
     * Create fix suggestion from error
     */
    private createFixSuggestion;
    /**
     * Auto-fix common issues
     */
    autoFix(code: string, language: string, errors: ValidationError[]): Promise<string>;
    /**
     * Add missing semicolons (basic implementation)
     */
    private addSemicolons;
    /**
     * Add missing imports
     */
    addMissingImports(code: string, imports: string[]): string;
    /**
     * Remove unused variables (prefix with underscore)
     */
    prefixUnusedVariables(code: string, unusedVars: string[]): string;
    /**
     * Fix common React issues
     */
    fixReactIssues(code: string): string;
    /**
     * Fix common TypeScript issues
     */
    fixTypeScriptIssues(code: string): string;
}
//# sourceMappingURL=code.fixer.d.ts.map