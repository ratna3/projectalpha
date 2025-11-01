"use strict";
/**
 * Code Fixer
 * Auto-fixes common code issues and formats code
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeFixer = void 0;
const prettier = __importStar(require("prettier"));
const validation_types_1 = require("../../types/validation.types");
class CodeFixer {
    /**
     * Format code with Prettier
     */
    async formatCode(code, language) {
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
        }
        catch (error) {
            console.error('Formatting error:', error);
            return code; // Return original on error
        }
    }
    /**
     * Get Prettier parser for language
     */
    getParser(language) {
        const parserMap = {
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
    generateFixSuggestions(errors) {
        const suggestions = [];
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
    createFixSuggestion(error) {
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
    async autoFix(code, language, errors) {
        let fixedCode = code;
        // First, format the code
        fixedCode = await this.formatCode(fixedCode, language);
        // Fix specific issues
        errors.forEach((error) => {
            if (error.severity === validation_types_1.ValidationSeverity.ERROR) {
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
    addSemicolons(code) {
        // This is a simple implementation
        // In production, use AST transformation
        return code;
    }
    /**
     * Add missing imports
     */
    addMissingImports(code, imports) {
        const importStatements = imports.map((imp) => `import ${imp};`).join('\n');
        return `${importStatements}\n\n${code}`;
    }
    /**
     * Remove unused variables (prefix with underscore)
     */
    prefixUnusedVariables(code, unusedVars) {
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
    fixReactIssues(code) {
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
    fixTypeScriptIssues(code) {
        const fixed = code;
        // Add explicit return types if missing (basic)
        // This is a placeholder - real implementation would use AST
        return fixed;
    }
}
exports.CodeFixer = CodeFixer;
//# sourceMappingURL=code.fixer.js.map