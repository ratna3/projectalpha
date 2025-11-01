/**
 * Validation Engine
 * Orchestrates code validation, syntax checking, and dependency resolution
 */

import { CodeValidator } from './code.validator';
import { DependencyResolver } from './dependency.resolver';
import { CodeFixer } from './code.fixer';
import {
  ValidationResult,
  ValidationError,
  ValidatedCode,
  CodeValidationConfig,
  ValidationSeverity,
  ValidationType,
} from '../../types/validation.types';
import { GeneratedFile } from '../../types/ai.types';

export class ValidationEngine {
  private codeValidator: CodeValidator;
  private dependencyResolver: DependencyResolver;
  private codeFixer: CodeFixer;

  constructor() {
    this.codeValidator = new CodeValidator();
    this.dependencyResolver = new DependencyResolver();
    this.codeFixer = new CodeFixer();
  }

  /**
   * Validate a single file
   */
  async validateFile(
    file: GeneratedFile,
    config: CodeValidationConfig = {}
  ): Promise<ValidatedCode> {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];
    const info: ValidationError[] = [];

    // 1. Syntax validation
    if (config.checkSyntax !== false) {
      const syntaxResult = this.codeValidator.validateSyntax(file.content, file.language);
      syntaxResult.errors.forEach((err) => {
        if (err.severity === ValidationSeverity.ERROR) {
          errors.push(err);
        } else if (err.severity === ValidationSeverity.WARNING) {
          warnings.push(err);
        } else {
          info.push(err);
        }
      });
    }

    // 2. Specific validation based on file type
    if (file.path.includes('component') || file.language === 'tsx') {
      const reactErrors = this.codeValidator.validateReactComponent(file.content);
      reactErrors.forEach((err) => {
        if (err.severity === ValidationSeverity.ERROR) {
          errors.push(err);
        } else {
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
      const deps = await this.dependencyResolver.extractDependencies(
        file.content,
        file.language
      );
      dependencyResolution = await this.dependencyResolver.resolveDependencies(deps);

      // Add info about missing dependencies
      if (dependencyResolution.missing.length > 0) {
        info.push({
          type: ValidationType.DEPENDENCY,
          severity: ValidationSeverity.INFO,
          message: `Missing dependencies: ${dependencyResolution.missing.join(', ')}`,
          suggestion: dependencyResolution.installCommand,
        });
      }
    }

    // 4. Auto-fix if enabled
    let fixedCode: string | undefined;
    let wasFixed = false;
    if (config.autoFix && errors.length > 0) {
      try {
        fixedCode = await this.codeFixer.autoFix(file.content, file.language, errors);
        wasFixed = fixedCode !== file.content;
      } catch (error) {
        console.error('Auto-fix failed:', error);
      }
    }

    // 5. Format code
    let formattedCode: string | undefined;
    try {
      formattedCode = await this.codeFixer.formatCode(file.content, file.language);
    } catch (error) {
      console.error('Formatting failed:', error);
    }

    // 6. Generate fix suggestions
    const fixes = this.codeFixer.generateFixSuggestions([...errors, ...warnings]);

    const validation: ValidationResult = {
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
  async validateFiles(
    files: GeneratedFile[],
    config: CodeValidationConfig = {}
  ): Promise<Map<string, ValidatedCode>> {
    const results = new Map<string, ValidatedCode>();

    // Validate files in parallel
    const validations = await Promise.all(
      files.map(async (file) => ({
        path: file.path,
        result: await this.validateFile(file, config),
      }))
    );

    validations.forEach(({ path, result }) => {
      results.set(path, result);
    });

    return results;
  }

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
  } {
    let totalErrors = 0;
    let totalWarnings = 0;
    let filesWithErrors = 0;
    let filesWithWarnings = 0;
    const allDeps = new Set<string>();
    const installCommands: string[] = [];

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
  async quickValidate(code: string, language: string): Promise<ValidationResult> {
    const syntaxResult = this.codeValidator.validateSyntax(code, language);
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];
    const info: ValidationError[] = [];

    syntaxResult.errors.forEach((err) => {
      if (err.severity === ValidationSeverity.ERROR) {
        errors.push(err);
      } else if (err.severity === ValidationSeverity.WARNING) {
        warnings.push(err);
      } else {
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
