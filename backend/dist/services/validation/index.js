"use strict";
/**
 * Validation Engine
 * Orchestrates code validation, syntax checking, and dependency resolution
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationEngine = void 0;
const code_validator_1 = require("./code.validator");
const dependency_resolver_1 = require("./dependency.resolver");
const code_fixer_1 = require("./code.fixer");
const validation_types_1 = require("../../types/validation.types");
class ValidationEngine {
    constructor() {
        this.codeValidator = new code_validator_1.CodeValidator();
        this.dependencyResolver = new dependency_resolver_1.DependencyResolver();
        this.codeFixer = new code_fixer_1.CodeFixer();
    }
    /**
     * Validate a single file
     */
    async validateFile(file, config = {}) {
        const errors = [];
        const warnings = [];
        const info = [];
        // 1. Syntax validation
        if (config.checkSyntax !== false) {
            const syntaxResult = this.codeValidator.validateSyntax(file.content, file.language);
            syntaxResult.errors.forEach((err) => {
                if (err.severity === validation_types_1.ValidationSeverity.ERROR) {
                    errors.push(err);
                }
                else if (err.severity === validation_types_1.ValidationSeverity.WARNING) {
                    warnings.push(err);
                }
                else {
                    info.push(err);
                }
            });
        }
        // 2. Specific validation based on file type
        if (file.path.includes('component') || file.language === 'tsx') {
            const reactErrors = this.codeValidator.validateReactComponent(file.content);
            reactErrors.forEach((err) => {
                if (err.severity === validation_types_1.ValidationSeverity.ERROR) {
                    errors.push(err);
                }
                else {
                    warnings.push(err);
                }
            });
        }
        if (file.path.includes('route') && file.language === 'typescript') {
            const routeErrors = this.codeValidator.validateExpressRoute(file.content);
            warnings.push(...routeErrors);
        }
        if (file.language === 'prisma') {
            const prismaErrors = this.codeValidator.validatePrismaSchema(file.content);
            errors.push(...prismaErrors);
        }
        // 3. Dependency extraction
        let dependencyResolution;
        if (config.checkDependencies !== false) {
            const deps = await this.dependencyResolver.extractDependencies(file.content, file.language);
            dependencyResolution = await this.dependencyResolver.resolveDependencies(deps);
            // Add info about missing dependencies
            if (dependencyResolution.missing.length > 0) {
                info.push({
                    type: validation_types_1.ValidationType.DEPENDENCY,
                    severity: validation_types_1.ValidationSeverity.INFO,
                    message: `Missing dependencies: ${dependencyResolution.missing.join(', ')}`,
                    suggestion: dependencyResolution.installCommand,
                });
            }
        }
        // 4. Auto-fix if enabled
        let fixedCode;
        let wasFixed = false;
        if (config.autoFix && errors.length > 0) {
            try {
                fixedCode = await this.codeFixer.autoFix(file.content, file.language, errors);
                wasFixed = fixedCode !== file.content;
            }
            catch (error) {
                console.error('Auto-fix failed:', error);
            }
        }
        // 5. Format code
        let formattedCode;
        try {
            formattedCode = await this.codeFixer.formatCode(file.content, file.language);
        }
        catch (error) {
            console.error('Formatting failed:', error);
        }
        // 6. Generate fix suggestions
        const fixes = this.codeFixer.generateFixSuggestions([...errors, ...warnings]);
        const validation = {
            success: errors.length === 0,
            errors,
            warnings,
            info,
            fixes,
            summary: {
                totalErrors: errors.length,
                totalWarnings: warnings.length,
                totalInfo: info.length,
                autoFixable: fixes.filter((f) => f.autoFixable).length,
            },
        };
        return {
            code: file.content,
            validation,
            dependencies: dependencyResolution || {
                dependencies: [],
                conflicts: [],
                missing: [],
                installCommand: '',
                summary: { total: 0, missing: 0, conflicts: 0, deprecated: 0 },
            },
            formatted: formattedCode,
            fixed: wasFixed,
        };
    }
    /**
     * Validate multiple files
     */
    async validateFiles(files, config = {}) {
        const results = new Map();
        // Validate files in parallel
        const validations = await Promise.all(files.map(async (file) => ({
            path: file.path,
            result: await this.validateFile(file, config),
        })));
        validations.forEach(({ path, result }) => {
            results.set(path, result);
        });
        return results;
    }
    /**
     * Get validation summary for multiple files
     */
    getValidationSummary(validations) {
        let totalErrors = 0;
        let totalWarnings = 0;
        let filesWithErrors = 0;
        let filesWithWarnings = 0;
        const allDeps = new Set();
        const installCommands = [];
        validations.forEach((validation) => {
            totalErrors += validation.validation.summary.totalErrors;
            totalWarnings += validation.validation.summary.totalWarnings;
            if (validation.validation.summary.totalErrors > 0) {
                filesWithErrors++;
            }
            if (validation.validation.summary.totalWarnings > 0) {
                filesWithWarnings++;
            }
            validation.dependencies.missing.forEach((dep) => allDeps.add(dep));
            if (validation.dependencies.installCommand) {
                installCommands.push(validation.dependencies.installCommand);
            }
        });
        return {
            totalFiles: validations.size,
            filesWithErrors,
            filesWithWarnings,
            totalErrors,
            totalWarnings,
            allDependencies: Array.from(allDeps),
            installCommand: installCommands.length > 0 ? installCommands[0] : '',
        };
    }
    /**
     * Quick validation (syntax only, no dependency resolution)
     */
    async quickValidate(code, language) {
        const syntaxResult = this.codeValidator.validateSyntax(code, language);
        const errors = [];
        const warnings = [];
        const info = [];
        syntaxResult.errors.forEach((err) => {
            if (err.severity === validation_types_1.ValidationSeverity.ERROR) {
                errors.push(err);
            }
            else if (err.severity === validation_types_1.ValidationSeverity.WARNING) {
                warnings.push(err);
            }
            else {
                info.push(err);
            }
        });
        return {
            success: errors.length === 0,
            errors,
            warnings,
            info,
            fixes: [],
            summary: {
                totalErrors: errors.length,
                totalWarnings: warnings.length,
                totalInfo: info.length,
                autoFixable: 0,
            },
        };
    }
}
exports.ValidationEngine = ValidationEngine;
//# sourceMappingURL=index.js.map