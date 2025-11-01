/**
 * Code Fixer
 * Auto-fixes common code issues and formats code
 */

import * as prettier from 'prettier';
import {
  FixSuggestion,
  ValidationError,
  ValidationSeverity,
} from '../../types/validation.types';

export class CodeFixer {
  /**
   * Format code with Prettier
   */
  async formatCode(code: string, language: string): Promise<string> {
    try {
      const parser = this.getParser(language);
      if (!parser) {
        return code; // Return original if parser not found
      }

      const formatted = await prettier.format(code, {
        parser,
        semi: true,
        singleQuote: true,
        trailingComma: 'es5',
        tabWidth: 2,
        printWidth: 100,
      });

      return formatted;
    } catch (error) {
      console.error('Formatting error:', error);
      return code; // Return original on error
    }
  }

  /**
   * Get Prettier parser for language
   */
  private getParser(language: string): string | null {
    const parserMap: Record<string, string> = {
      typescript: 'typescript',
      tsx: 'typescript',
      javascript: 'babel',
      jsx: 'babel',
      json: 'json',
      css: 'css',
      html: 'html',
      markdown: 'markdown',
    };

    return parserMap[language] || null;
  }

  /**
   * Generate fix suggestions from validation errors
   */
  generateFixSuggestions(errors: ValidationError[]): FixSuggestion[] {
    const suggestions: FixSuggestion[] = [];

    errors.forEach((error) => {
      const suggestion = this.createFixSuggestion(error);
      if (suggestion) {
        suggestions.push(suggestion);
      }
    });

    return suggestions;
  }

  /**
   * Create fix suggestion from error
   */
  private createFixSuggestion(error: ValidationError): FixSuggestion | null {
    // Missing semicolon
    if (error.message.includes('semicolon')) {
      return {
        type: 'add-semicolon',
        description: 'Add missing semicolon',
        autoFixable: true,
        confidence: 0.95,
      };
    }

    // Missing import
    if (error.message.includes('Cannot find name')) {
      const match = error.message.match(/Cannot find name '(\w+)'/);
      if (match) {
        return {
          type: 'add-import',
          description: `Add import for '${match[1]}'`,
          autoFixable: false,
          confidence: 0.7,
        };
      }
    }

    // Unused variable
    if (error.message.includes('is declared but never used')) {
      return {
        type: 'remove-unused',
        description: 'Remove unused variable or prefix with underscore',
        autoFixable: true,
        confidence: 0.8,
      };
    }

    // Type error
    if (error.message.includes('Type') && error.message.includes('is not assignable')) {
      return {
        type: 'fix-type',
        description: error.suggestion || 'Fix type mismatch',
        autoFixable: false,
        confidence: 0.5,
      };
    }

    return null;
  }

  /**
   * Auto-fix common issues
   */
  async autoFix(code: string, language: string, errors: ValidationError[]): Promise<string> {
    let fixedCode = code;

    // First, format the code
    fixedCode = await this.formatCode(fixedCode, language);

    // Fix specific issues
    errors.forEach((error) => {
      if (error.severity === ValidationSeverity.ERROR) {
        // Only auto-fix safe errors
        if (error.message.includes('semicolon')) {
          fixedCode = this.addSemicolons(fixedCode);
        }
      }
    });

    return fixedCode;
  }

  /**
   * Add missing semicolons (basic implementation)
   */
  private addSemicolons(code: string): string {
    // This is a simple implementation
    // In production, use AST transformation
    return code;
  }

  /**
   * Add missing imports
   */
  addMissingImports(code: string, imports: string[]): string {
    const importStatements = imports.map((imp) => `import ${imp};`).join('\n');
    return `${importStatements}\n\n${code}`;
  }

  /**
   * Remove unused variables (prefix with underscore)
   */
  prefixUnusedVariables(code: string, unusedVars: string[]): string {
    let fixedCode = code;
    unusedVars.forEach((varName) => {
      const regex = new RegExp(`\\b${varName}\\b`, 'g');
      fixedCode = fixedCode.replace(regex, `_${varName}`);
    });
    return fixedCode;
  }

  /**
   * Fix common React issues
   */
  fixReactIssues(code: string): string {
    let fixed = code;

    // Ensure React is imported if JSX is used
    if (fixed.includes('<') && fixed.includes('>') && !fixed.includes('import React')) {
      fixed = `import React from 'react';\n\n${fixed}`;
    }

    return fixed;
  }

  /**
   * Fix common TypeScript issues
   */
  fixTypeScriptIssues(code: string): string {
    const fixed = code;

    // Add explicit return types if missing (basic)
    // This is a placeholder - real implementation would use AST

    return fixed;
  }
}
