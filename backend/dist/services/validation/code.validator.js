"use strict";
/**
 * Code Validator
 * Validates TypeScript/JavaScript code syntax and structure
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
exports.CodeValidator = void 0;
const ts = __importStar(require("typescript"));
const acorn_1 = require("acorn");
const validation_types_1 = require("../../types/validation.types");
class CodeValidator {
    /**
     * Validate TypeScript/JavaScript syntax
     */
    validateSyntax(code, language) {
        const errors = [];
        let valid = true;
        try {
            if (language === 'typescript' || language === 'tsx') {
                valid = this.validateTypeScript(code, errors);
            }
            else if (language === 'javascript' || language === 'jsx') {
                valid = this.validateJavaScript(code, errors);
            }
            else if (language === 'json') {
                valid = this.validateJSON(code, errors);
            }
            else {
                // For other languages, just return valid
                return { valid: true, errors: [], language };
            }
        }
        catch (error) {
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: validation_types_1.ValidationSeverity.ERROR,
                message: `Unexpected validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
            });
            valid = false;
        }
        return { valid, errors, language };
    }
    /**
     * Validate TypeScript code
     */
    validateTypeScript(code, errors) {
        const sourceFile = ts.createSourceFile('temp.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        const diagnostics = this.getTypeScriptDiagnostics(sourceFile, code);
        diagnostics.forEach((diagnostic) => {
            const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');
            let line;
            let column;
            if (diagnostic.file && diagnostic.start !== undefined) {
                const { line: lineNum, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start);
                line = lineNum + 1;
                column = character + 1;
            }
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: diagnostic.category === ts.DiagnosticCategory.Error
                    ? validation_types_1.ValidationSeverity.ERROR
                    : validation_types_1.ValidationSeverity.WARNING,
                message,
                line,
                column,
                code: `TS${diagnostic.code}`,
            });
        });
        return errors.filter((e) => e.severity === validation_types_1.ValidationSeverity.ERROR).length === 0;
    }
    /**
     * Get TypeScript diagnostics
     */
    getTypeScriptDiagnostics(sourceFile, _code) {
        const compilerOptions = {
            jsx: ts.JsxEmit.React,
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ESNext,
            strict: false,
            noEmit: true,
            skipLibCheck: true,
        };
        const host = {
            getSourceFile: (fileName) => {
                if (fileName === sourceFile.fileName) {
                    return sourceFile;
                }
                return undefined;
            },
            writeFile: () => { },
            getCurrentDirectory: () => '',
            getDirectories: () => [],
            fileExists: () => true,
            readFile: () => '',
            getCanonicalFileName: (fileName) => fileName,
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
    validateJavaScript(code, errors) {
        try {
            (0, acorn_1.parse)(code, {
                ecmaVersion: 'latest',
                sourceType: 'module',
                locations: true,
            });
            return true;
        }
        catch (error) {
            if (error && typeof error === 'object' && 'message' in error) {
                const parseError = error;
                errors.push({
                    type: validation_types_1.ValidationType.SYNTAX,
                    severity: validation_types_1.ValidationSeverity.ERROR,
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
    validateJSON(code, errors) {
        try {
            JSON.parse(code);
            return true;
        }
        catch (error) {
            if (error instanceof SyntaxError) {
                errors.push({
                    type: validation_types_1.ValidationType.SYNTAX,
                    severity: validation_types_1.ValidationSeverity.ERROR,
                    message: error.message,
                });
            }
            return false;
        }
    }
    /**
     * Validate React component structure
     */
    validateReactComponent(code) {
        const errors = [];
        // Check for export
        if (!code.includes('export default') && !code.includes('export const') && !code.includes('export function')) {
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: validation_types_1.ValidationSeverity.WARNING,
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
                        type: validation_types_1.ValidationType.SYNTAX,
                        severity: validation_types_1.ValidationSeverity.ERROR,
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
    validateExpressRoute(code) {
        const errors = [];
        // Check for Router or express instance
        if (!code.includes('Router()') && !code.includes('express()')) {
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: validation_types_1.ValidationSeverity.WARNING,
                message: 'Express route should use Router() or express()',
                suggestion: 'Import and use express.Router()',
            });
        }
        // Check for export
        if (!code.includes('export default') && !code.includes('export {')) {
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: validation_types_1.ValidationSeverity.WARNING,
                message: 'Route should be exported',
            });
        }
        return errors;
    }
    /**
     * Validate Prisma schema
     */
    validatePrismaSchema(code) {
        const errors = [];
        // Check for datasource
        if (!code.includes('datasource db')) {
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: validation_types_1.ValidationSeverity.ERROR,
                message: 'Prisma schema must include a datasource block',
            });
        }
        // Check for generator
        if (!code.includes('generator client')) {
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: validation_types_1.ValidationSeverity.ERROR,
                message: 'Prisma schema must include a generator block',
            });
        }
        // Check for at least one model
        if (!code.includes('model ')) {
            errors.push({
                type: validation_types_1.ValidationType.SYNTAX,
                severity: validation_types_1.ValidationSeverity.WARNING,
                message: 'Prisma schema should define at least one model',
            });
        }
        return errors;
    }
}
exports.CodeValidator = CodeValidator;
//# sourceMappingURL=code.validator.js.map