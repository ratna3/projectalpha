/**
 * Code Validator
 * Validates TypeScript/JavaScript code syntax and structure
 */
import { ValidationError, SyntaxCheckResult } from '../../types/validation.types';
export declare class CodeValidator {
    /**
     * Validate TypeScript/JavaScript syntax
     */
    validateSyntax(code: string, language: string): SyntaxCheckResult;
    /**
     * Validate TypeScript code
     */
    private validateTypeScript;
    /**
     * Get TypeScript diagnostics
     */
    private getTypeScriptDiagnostics;
    /**
     * Validate JavaScript code
     */
    private validateJavaScript;
    /**
     * Validate JSON
     */
    private validateJSON;
    /**
     * Validate React component structure
     */
    validateReactComponent(code: string): ValidationError[];
    /**
     * Validate Express route structure
     */
    validateExpressRoute(code: string): ValidationError[];
    /**
     * Validate Prisma schema
     */
    validatePrismaSchema(code: string): ValidationError[];
}
//# sourceMappingURL=code.validator.d.ts.map