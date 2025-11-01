/**
 * Code Validator
 * Validates TypeScript/JavaScript code syntax and structure
 */

import * as ts from 'typescript';
import { parse } from 'acorn';
import {
  ValidationError,
  ValidationSeverity,
  ValidationType,
  SyntaxCheckResult,
} from '../../types/validation.types';

export class CodeValidator {
  /**
   * Validate TypeScript/JavaScript syntax
   */
  validateSyntax(code: string, language: string): SyntaxCheckResult {
    const errors: ValidationError[] = [];
    let valid = true;

    try {
      if (language === 'typescript' || language === 'tsx') {
        valid = this.validateTypeScript(code, errors);
      } else if (language === 'javascript' || language === 'jsx') {
        valid = this.validateJavaScript(code, errors);
      } else if (language === 'json') {
        valid = this.validateJSON(code, errors);
      } else {
        // For other languages, just return valid
        return { valid: true, errors: [], language };
      }
    } catch (error) {
      errors.push({
        type: ValidationType.SYNTAX,
        severity: ValidationSeverity.ERROR,
        message: `Unexpected validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      });
      valid = false;
    }

    return { valid, errors, language };
  }

  /**
   * Validate TypeScript code
   */
  private validateTypeScript(code: string, errors: ValidationError[]): boolean {
    const sourceFile = ts.createSourceFile(
      'temp.tsx',
      code,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    );

    const diagnostics = this.getTypeScriptDiagnostics(sourceFile, code);

    diagnostics.forEach((diagnostic) => {
      const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
      let line: number | undefined;
      let column: number | undefined;

      if (diagnostic.file && diagnostic.start !== undefined) {
        const { line: lineNum, character } = diagnostic.file.getLineAndCharacterOfPosition(
          diagnostic.start
        );
        line = lineNum + 1;
        column = character + 1;
      }

      errors.push({
        type: ValidationType.SYNTAX,
        severity: diagnostic.category === ts.DiagnosticCategory.Error
          ? ValidationSeverity.ERROR
          : ValidationSeverity.WARNING,
        message,
        line,
        column,
        code: `TS${diagnostic.code}`,
      });
    });

    return errors.filter((e) => e.severity === ValidationSeverity.ERROR).length === 0;
  }

  /**
   * Get TypeScript diagnostics
   */
  private getTypeScriptDiagnostics(
    sourceFile: ts.SourceFile,
    _code: string
  ): ts.Diagnostic[] {
    const compilerOptions: ts.CompilerOptions = {
      jsx: ts.JsxEmit.React,
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ESNext,
      strict: false,
      noEmit: true,
      skipLibCheck: true,
    };

    const host: ts.CompilerHost = {
      getSourceFile: (fileName: string) => {
        if (fileName === sourceFile.fileName) {
          return sourceFile;
        }
        return undefined;
      },
      writeFile: () => {},
      getCurrentDirectory: () => '',
      getDirectories: () => [],
      fileExists: () => true,
      readFile: () => '',
      getCanonicalFileName: (fileName: string) => fileName,
      useCaseSensitiveFileNames: () => true,
      getNewLine: () => '\n',
      getDefaultLibFileName: () => 'lib.d.ts',
    };

    const program = ts.createProgram([sourceFile.fileName], compilerOptions, host);
    
    // Get syntactic diagnostics (syntax errors)
    const syntacticDiagnostics = program.getSyntacticDiagnostics(sourceFile);
    
    return [...syntacticDiagnostics];
  }

  /**
   * Validate JavaScript code
   */
  private validateJavaScript(code: string, errors: ValidationError[]): boolean {
    try {
      parse(code, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        locations: true,
      });
      return true;
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'message' in error) {
        const parseError = error as { message: string; pos?: number; loc?: { line: number; column: number } };
        errors.push({
          type: ValidationType.SYNTAX,
          severity: ValidationSeverity.ERROR,
          message: parseError.message,
          line: parseError.loc?.line,
          column: parseError.loc?.column,
        });
      }
      return false;
    }
  }

  /**
   * Validate JSON
   */
  private validateJSON(code: string, errors: ValidationError[]): boolean {
    try {
      JSON.parse(code);
      return true;
    } catch (error) {
      if (error instanceof SyntaxError) {
        errors.push({
          type: ValidationType.SYNTAX,
          severity: ValidationSeverity.ERROR,
          message: error.message,
        });
      }
      return false;
    }
  }

  /**
   * Validate React component structure
   */
  validateReactComponent(code: string): ValidationError[] {
    const errors: ValidationError[] = [];

    // Check for export
    if (!code.includes('export default') && !code.includes('export const') && !code.includes('export function')) {
      errors.push({
        type: ValidationType.SYNTAX,
        severity: ValidationSeverity.WARNING,
        message: 'Component should have an export statement',
        suggestion: 'Add "export default" or "export const" to your component',
      });
    }

    // Check for hooks in wrong places (basic check)
    const lines = code.split('\n');
    lines.forEach((line, index) => {
      if (line.trim().startsWith('if') || line.trim().startsWith('for') || line.trim().startsWith('while')) {
        const nextLines = lines.slice(index, index + 5).join('\n');
        if (nextLines.includes('useState') || nextLines.includes('useEffect')) {
          errors.push({
            type: ValidationType.SYNTAX,
            severity: ValidationSeverity.ERROR,
            message: 'React hooks cannot be called inside loops or conditions',
            line: index + 1,
            suggestion: 'Move hooks to the top level of your component',
          });
        }
      }
    });

    return errors;
  }

  /**
   * Validate Express route structure
   */
  validateExpressRoute(code: string): ValidationError[] {
    const errors: ValidationError[] = [];

    // Check for Router or express instance
    if (!code.includes('Router()') && !code.includes('express()')) {
      errors.push({
        type: ValidationType.SYNTAX,
        severity: ValidationSeverity.WARNING,
        message: 'Express route should use Router() or express()',
        suggestion: 'Import and use express.Router()',
      });
    }

    // Check for export
    if (!code.includes('export default') && !code.includes('export {')) {
      errors.push({
        type: ValidationType.SYNTAX,
        severity: ValidationSeverity.WARNING,
        message: 'Route should be exported',
      });
    }

    return errors;
  }

  /**
   * Validate Prisma schema
   */
  validatePrismaSchema(code: string): ValidationError[] {
    const errors: ValidationError[] = [];

    // Check for datasource
    if (!code.includes('datasource db')) {
      errors.push({
        type: ValidationType.SYNTAX,
        severity: ValidationSeverity.ERROR,
        message: 'Prisma schema must include a datasource block',
      });
    }

    // Check for generator
    if (!code.includes('generator client')) {
      errors.push({
        type: ValidationType.SYNTAX,
        severity: ValidationSeverity.ERROR,
        message: 'Prisma schema must include a generator block',
      });
    }

    // Check for at least one model
    if (!code.includes('model ')) {
      errors.push({
        type: ValidationType.SYNTAX,
        severity: ValidationSeverity.WARNING,
        message: 'Prisma schema should define at least one model',
      });
    }

    return errors;
  }
}
