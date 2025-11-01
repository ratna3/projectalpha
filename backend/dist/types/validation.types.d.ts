/**
 * Validation Type Definitions
 * Types for code validation, syntax checking, and dependency resolution
 */
export declare enum ValidationSeverity {
    ERROR = "error",
    WARNING = "warning",
    INFO = "info"
}
export declare enum ValidationType {
    SYNTAX = "syntax",
    TYPE = "type",
    DEPENDENCY = "dependency",
    STYLE = "style",
    SECURITY = "security"
}
export interface ValidationError {
    type: ValidationType;
    severity: ValidationSeverity;
    message: string;
    line?: number;
    column?: number;
    file?: string;
    code?: string;
    suggestion?: string;
}
export interface FixSuggestion {
    type: string;
    description: string;
    autoFixable: boolean;
    fix?: string;
    confidence: number;
}
export interface ValidationResult {
    success: boolean;
    errors: ValidationError[];
    warnings: ValidationError[];
    info: ValidationError[];
    fixes: FixSuggestion[];
    summary: {
        totalErrors: number;
        totalWarnings: number;
        totalInfo: number;
        autoFixable: number;
    };
}
export interface DependencyInfo {
    name: string;
    version?: string;
    type: 'npm' | 'types' | 'peer' | 'dev';
    required: boolean;
    installed?: boolean;
    latestVersion?: string;
    conflicts?: string[];
    deprecated?: boolean;
    securityIssues?: string[];
}
export interface DependencyResolution {
    dependencies: DependencyInfo[];
    conflicts: Array<{
        package: string;
        requested: string[];
        resolution: string;
    }>;
    missing: string[];
    installCommand: string;
    summary: {
        total: number;
        missing: number;
        conflicts: number;
        deprecated: number;
    };
}
export interface SyntaxCheckResult {
    valid: boolean;
    errors: ValidationError[];
    parseTree?: unknown;
    language: string;
}
export interface CodeValidationConfig {
    checkSyntax?: boolean;
    checkTypes?: boolean;
    checkDependencies?: boolean;
    checkStyle?: boolean;
    autoFix?: boolean;
    strict?: boolean;
}
export interface ValidatedCode {
    code: string;
    validation: ValidationResult;
    dependencies: DependencyResolution;
    formatted?: string;
    fixed?: boolean;
}
//# sourceMappingURL=validation.types.d.ts.map