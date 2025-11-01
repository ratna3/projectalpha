/**
 * Validation Engine
 * Orchestrates code validation, syntax checking, and dependency resolution
 */
import { ValidationResult, ValidatedCode, CodeValidationConfig } from '../../types/validation.types';
import { GeneratedFile } from '../../types/ai.types';
export declare class ValidationEngine {
    private codeValidator;
    private dependencyResolver;
    private codeFixer;
    constructor();
    /**
     * Validate a single file
     */
    validateFile(file: GeneratedFile, config?: CodeValidationConfig): Promise<ValidatedCode>;
    /**
     * Validate multiple files
     */
    validateFiles(files: GeneratedFile[], config?: CodeValidationConfig): Promise<Map<string, ValidatedCode>>;
    /**
     * Get validation summary for multiple files
     */
    getValidationSummary(validations: Map<string, ValidatedCode>): {
        totalFiles: number;
        filesWithErrors: number;
        filesWithWarnings: number;
        totalErrors: number;
        totalWarnings: number;
        allDependencies: string[];
        installCommand: string;
    };
    /**
     * Quick validation (syntax only, no dependency resolution)
     */
    quickValidate(code: string, language: string): Promise<ValidationResult>;
}
//# sourceMappingURL=index.d.ts.map