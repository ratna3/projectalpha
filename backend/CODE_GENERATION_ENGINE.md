# Code Generation Engine - Phase 2.2 Implementation

## Overview

The Code Generation Engine extends Phase 2.1's AI Service with comprehensive validation, syntax checking, and dependency resolution. Every piece of generated code is now automatically validated before being returned to the user.

## Architecture

### Core Components

1. **CodeValidator** (`code.validator.ts`)
   - TypeScript/JavaScript syntax validation using TypeScript Compiler API
   - React component structure validation
   - Express route validation
   - Prisma schema validation
   - JSON validation

2. **DependencyResolver** (`dependency.resolver.ts`)
   - Extracts npm dependencies from import statements
   - Fetches package metadata from npm registry
   - Resolves version conflicts
   - Detects deprecated packages
   - Generates install commands

3. **CodeFixer** (`code.fixer.ts`)
   - Auto-formats code with Prettier
   - Generates fix suggestions
   - Identifies auto-fixable issues
   - Provides confidence scores for fixes

4. **ValidationEngine** (`index.ts`)
   - Orchestrates all validators
   - Validates single or multiple files
   - Parallel validation for performance
   - Generates comprehensive validation reports

## Features

### ✅ Syntax Validation

Validates code syntax using appropriate parsers:

- **TypeScript/TSX**: Uses TypeScript Compiler API for accurate syntax checking
- **JavaScript/JSX**: Uses Acorn parser for ECMAScript validation
- **JSON**: Native JSON.parse validation
- **Prisma**: Schema structure validation

```typescript
const validationEngine = new ValidationEngine();
const result = await validationEngine.quickValidate(code, 'typescript');

console.log(result.success); // true/false
console.log(result.errors);  // Array of syntax errors
```

### ✅ Dependency Resolution

Automatically extracts and resolves dependencies:

```typescript
const resolver = new DependencyResolver();

// Extract dependencies from code
const deps = await resolver.extractDependencies(code, 'typescript');
// => ['react', 'react-dom', '@tanstack/react-query']

// Resolve with version info
const resolution = await resolver.resolveDependencies(deps);

console.log(resolution.missing);          // Packages not installed
console.log(resolution.installCommand);   // npm install ...
console.log(resolution.dependencies);     // Full package info
```

### ✅ Code Formatting

Automatic code formatting with Prettier:

```typescript
const fixer = new CodeFixer();
const formatted = await fixer.formatCode(code, 'typescript');
```

### ✅ Validation Reports

Comprehensive validation with actionable insights:

```typescript
const validated = await validationEngine.validateFile(file, {
  checkSyntax: true,
  checkDependencies: true,
  autoFix: false,
});

console.log(validated.validation.summary);
// {
//   totalErrors: 2,
//   totalWarnings: 1,
//   totalInfo: 3,
//   autoFixable: 1
// }

console.log(validated.dependencies.missing);
// ['react-router-dom', '@types/node']

console.log(validated.formatted); // Prettier-formatted code
```

## Integration with AI Service

The validation engine is automatically integrated into the AI code generation pipeline:

### Flow

```
AI Generate Code
      ↓
Parse Response
      ↓
Validate Syntax ──→ Errors/Warnings
      ↓
Extract Dependencies ──→ Missing packages
      ↓
Resolve Versions ──→ Install commands
      ↓
Format Code ──→ Prettier
      ↓
Generate Fixes ──→ Suggestions
      ↓
Return Results + Validation Report
```

### Example Response

```json
{
  "success": true,
  "data": {
    "files": [
      {
        "path": "src/components/Button.tsx",
        "content": "// Generated code",
        "language": "typescript"
      }
    ],
    "dependencies": {
      "npm": ["clsx"],
      "types": ["@types/react"]
    },
    "validation": {
      "summary": {
        "totalFiles": 1,
        "filesWithErrors": 0,
        "filesWithWarnings": 1,
        "totalErrors": 0,
        "totalWarnings": 1,
        "allDependencies": ["clsx"],
        "installCommand": "npm install clsx"
      }
    }
  }
}
```

## API Endpoints

### Validate Code Manually

**POST** `/api/ai/validate`

Validate code without generating new code.

**Request:**
```json
{
  "code": "const Button = () => { return <button>Click</button> }",
  "language": "tsx"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "errors": [],
    "warnings": [
      {
        "type": "syntax",
        "severity": "warning",
        "message": "Component should have an export statement",
        "suggestion": "Add 'export default' or 'export const' to your component"
      }
    ],
    "info": [],
    "fixes": [],
    "summary": {
      "totalErrors": 0,
      "totalWarnings": 1,
      "totalInfo": 0,
      "autoFixable": 0
    }
  }
}
```

## Validation Types

### 1. Syntax Validation

- **TypeScript**: Full syntax checking, no type checking (for performance)
- **JavaScript**: ECMAScript syntax validation
- **JSON**: Structure validation
- **Prisma**: Schema format validation

### 2. React Component Validation

Checks for:
- Export statements
- Hooks usage (not in loops/conditions)
- Component naming conventions

### 3. Express Route Validation

Checks for:
- Router instance usage
- Route exports
- Proper HTTP methods

### 4. Prisma Schema Validation

Checks for:
- Datasource block
- Generator block
- Model definitions

## Dependency Resolution

### Extraction

Uses TypeScript AST to parse import statements:

```typescript
import React from 'react';                    // => 'react'
import { useState } from 'react';             // => 'react'
import { useQuery } from '@tanstack/react-query';  // => '@tanstack/react-query'
import './styles.css';                        // => ignored (relative)
```

### Version Resolution

Fetches package metadata from npm registry:

```typescript
{
  name: 'react',
  version: '18.2.0',
  latestVersion: '18.2.0',
  type: 'npm',
  required: true,
  installed: false,
  deprecated: false
}
```

### Install Commands

Automatically generates appropriate install commands:

```bash
npm install react react-dom @tanstack/react-query && npm install --save-dev @types/react @types/react-dom
```

## Error Reporting

### Error Structure

```typescript
{
  type: 'syntax' | 'type' | 'dependency' | 'style' | 'security',
  severity: 'error' | 'warning' | 'info',
  message: 'Error description',
  line: 10,
  column: 5,
  file: 'Button.tsx',
  code: 'TS1005',
  suggestion: 'How to fix'
}
```

### Severity Levels

- **ERROR**: Code won't compile/run
- **WARNING**: Code might work but not ideal
- **INFO**: Suggestions for improvement

## Auto-Fix Capabilities

### Current Auto-Fixes

1. **Code Formatting**: Prettier formatting
2. **Import Organization**: (Future)
3. **Semicolons**: (Future)
4. **Unused Variables**: Prefix with underscore

### Fix Suggestions

```typescript
{
  type: 'add-import',
  description: "Add import for 'useState'",
  autoFixable: false,
  confidence: 0.7
}
```

## Performance

### Optimization Strategies

1. **Parallel Validation**: Multiple files validated concurrently
2. **Syntax-Only Checking**: Skip expensive type checking
3. **Caching**: Cache npm package metadata
4. **Lazy Loading**: Load validators on-demand

### Benchmarks

- Syntax validation: ~50-200ms per file
- Dependency resolution: ~100-500ms (network dependent)
- Code formatting: ~50-100ms per file
- Total: ~200-800ms for typical component

## Configuration

### Validation Options

```typescript
interface CodeValidationConfig {
  checkSyntax?: boolean;      // Default: true
  checkTypes?: boolean;        // Default: false (expensive)
  checkDependencies?: boolean; // Default: true
  checkStyle?: boolean;        // Default: false
  autoFix?: boolean;          // Default: false
  strict?: boolean;           // Default: false
}
```

### Usage

```typescript
const result = await validationEngine.validateFile(file, {
  checkSyntax: true,
  checkDependencies: true,
  autoFix: true,
  strict: false,
});
```

## Examples

### Example 1: Validate React Component

```typescript
const code = `
import React from 'react';

const Button = ({ onClick, children }) => {
  return (
    <button onClick={onClick} className="btn">
      {children}
    </button>
  );
};

export default Button;
`;

const result = await validationEngine.quickValidate(code, 'tsx');
// Result: success=true, no errors
```

### Example 2: Detect Missing Dependencies

```typescript
const code = `
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

export const useUsers = () => {
  return useQuery(['users'], () => axios.get('/api/users'));
};
`;

const file = { path: 'hooks/useUsers.ts', content: code, language: 'typescript' };
const validated = await validationEngine.validateFile(file);

console.log(validated.dependencies.missing);
// ['@tanstack/react-query', 'axios']

console.log(validated.dependencies.installCommand);
// 'npm install @tanstack/react-query axios'
```

### Example 3: Validate with Auto-Fix

```typescript
const messyCode = `
const Button=({onClick})=>{return <button onClick={onClick}>Click</button>}
`;

const file = { path: 'Button.tsx', content: messyCode, language: 'tsx' };
const validated = await validationEngine.validateFile(file, { autoFix: true });

console.log(validated.formatted);
// Prettier-formatted, readable code
```

## Error Handling

### Validation Errors

All validation errors are caught and reported gracefully:

```typescript
try {
  const result = await validationEngine.validateFile(file);
} catch (error) {
  // Validation never throws - errors are in result.errors
}
```

### Network Errors

Dependency resolution handles network failures:

```typescript
// If npm registry is unreachable:
{
  name: 'package-name',
  type: 'npm',
  required: true,
  installed: false,
  // Other fields unavailable
}
```

## Future Enhancements

### Phase 2.3: Advanced Validation

- [ ] Full TypeScript type checking
- [ ] ESLint integration
- [ ] Security vulnerability scanning
- [ ] License compliance checking
- [ ] Bundle size estimation

### Phase 3: Testing Integration

- [ ] Auto-generate unit tests
- [ ] Test coverage analysis
- [ ] Integration test suggestions

### Phase 4: Performance

- [ ] Worker threads for validation
- [ ] Incremental validation
- [ ] Validation caching
- [ ] Streaming validation results

## Troubleshooting

### Issue: Validation Too Slow

**Solution**: Disable dependency checking or use quickValidate()

```typescript
const result = await validationEngine.quickValidate(code, language);
// Only syntax checking, much faster
```

### Issue: False Positives

**Solution**: Some warnings are expected, focus on errors

```typescript
const hasErrors = result.errors.length > 0;
const hasWarnings = result.warnings.length > 0;

if (hasErrors) {
  // Critical issues
} else if (hasWarnings) {
  // Optional improvements
}
```

### Issue: Missing Type Definitions

**Solution**: Dependency resolver detects missing @types packages

```typescript
console.log(validated.dependencies.dependencies);
// Will include @types/react, @types/node, etc.
```

## Resources

- [TypeScript Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)
- [Acorn Parser](https://github.com/acornjs/acorn)
- [Prettier](https://prettier.io/)
- [npm Registry API](https://github.com/npm/registry/blob/master/docs/REGISTRY-API.md)

---

**Status**: ✅ Phase 2.2 Complete  
**Next Phase**: 2.3 Template System (Project templates, Component library, Configuration files)
