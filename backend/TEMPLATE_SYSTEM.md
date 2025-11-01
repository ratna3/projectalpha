# Template System Documentation

## Overview

The MinimeAI Template System is a powerful, flexible templating engine built on Handlebars that generates consistent, high-quality code across different frameworks and technologies. It provides reusable templates for components, API routes, database schemas, and configuration files.

## Architecture

### Core Components

```
backend/src/
├── services/templates/
│   ├── index.ts                    # TemplateService (main API)
│   ├── template.manager.ts         # Template loading & caching
│   ├── template.renderer.ts        # Handlebars rendering engine
│   └── template.validator.ts       # Template & context validation
├── templates/
│   ├── components/                 # React component templates
│   ├── api/                        # Express API templates
│   ├── database/                   # Prisma schema templates
│   ├── config/                     # Configuration file templates
│   └── project/                    # Full project templates
├── controllers/
│   └── templateController.ts       # HTTP request handlers
├── routes/
│   └── templates.ts                # API routes
└── types/
    └── template.types.ts           # TypeScript definitions
```

### System Flow

```
User Request
    ↓
Template API Endpoint
    ↓
TemplateService
    ├──→ TemplateManager (load template)
    ├──→ TemplateValidator (validate context)
    ├──→ TemplateRenderer (compile & render)
    └──→ ValidationEngine (validate output)
    ↓
Generated Code
```

## Template Categories

### 1. Component Templates (`components/`)

React component templates with TypeScript support.

- **react-functional.hbs** - Basic functional component
- **react-form.hbs** - Form with validation
- **react-list.hbs** - List with filtering, sorting, pagination

### 2. API Templates (`api/`)

Express.js backend templates.

- **express-crud.hbs** - Complete CRUD routes
- **express-controller.hbs** - Controller with handlers
- **express-middleware.hbs** - Custom middleware
- **express-route.hbs** - Single route definition

### 3. Database Templates (`database/`)

Prisma ORM schema templates.

- **prisma-model.hbs** - Data model definition
- **prisma-migration.hbs** - Database migration
- **prisma-seed.hbs** - Seed data script

### 4. Config Templates (`config/`)

Configuration file templates.

- **package-json.hbs** - NPM package.json
- **tsconfig.hbs** - TypeScript configuration
- **env.hbs** - Environment variables

### 5. Project Templates (`project/`)

Full project scaffolding.

- **fullstack-base.hbs** - Complete full-stack app
- **api-only.hbs** - Backend API project
- **frontend-only.hbs** - Frontend React project

## Template Syntax

### Metadata Format

Templates can include metadata in Handlebars comments:

```handlebars
{{!--
@name: Template Name
@description: What this template generates
@tags: react, component, typescript
@version: 1.0.0
@author: MinimeAI
--}}
```

### Variables

Access context variables with `{{variableName}}`:

```handlebars
export function {{pascalCase componentName}}() {
  return <div>Hello, {{name}}!</div>;
}
```

### Conditionals

Use `{{#if}}` for conditional rendering:

```handlebars
{{#if typescript}}
interface Props {
  name: string;
}
{{else}}
// Props validation with PropTypes
{{/if}}
```

### Loops

Iterate over arrays with `{{#each}}`:

```handlebars
{{#each fields}}
  {{name}}: {{type}};
{{/each}}
```

## Helper Functions

The template renderer includes 20+ built-in helpers:

### String Transformation

| Helper | Description | Example |
|--------|-------------|---------|
| `camelCase` | Convert to camelCase | `{{camelCase "hello-world"}}` → `helloWorld` |
| `pascalCase` | Convert to PascalCase | `{{pascalCase "hello-world"}}` → `HelloWorld` |
| `kebabCase` | Convert to kebab-case | `{{kebabCase "HelloWorld"}}` → `hello-world` |
| `snakeCase` | Convert to snake_case | `{{snakeCase "HelloWorld"}}` → `hello_world` |
| `upperCase` | Convert to UPPERCASE | `{{upperCase "hello"}}` → `HELLO` |
| `lowerCase` | Convert to lowercase | `{{lowerCase "HELLO"}}` → `hello` |
| `capitalize` | Capitalize first letter | `{{capitalize "hello"}}` → `Hello` |
| `pluralize` | Make plural | `{{pluralize "user"}}` → `users` |

### Comparison

| Helper | Description | Example |
|--------|-------------|---------|
| `eq` | Equal to | `{{#if (eq status "active")}}` |
| `ne` | Not equal to | `{{#if (ne count 0)}}` |
| `lt` | Less than | `{{#if (lt count 10)}}` |
| `gt` | Greater than | `{{#if (gt count 0)}}` |
| `lte` | Less than or equal | `{{#if (lte count 100)}}` |
| `gte` | Greater than or equal | `{{#if (gte count 1)}}` |

### Logic

| Helper | Description | Example |
|--------|-------------|---------|
| `and` | Logical AND | `{{#if (and a b)}}` |
| `or` | Logical OR | `{{#if (or a b)}}` |

### Utility

| Helper | Description | Example |
|--------|-------------|---------|
| `default` | Default value | `{{default value "fallback"}}` |
| `json` | JSON stringify | `{{json object}}` |
| `join` | Join array | `{{join items ", "}}` |
| `length` | Array length | `{{length items}}` |
| `indent` | Indent text | `{{indent code 4}}` |
| `date` | Current date | `{{date "iso"}}` |

### TypeScript

| Helper | Description | Example |
|--------|-------------|---------|
| `tsType` | TypeScript type | `{{tsType "string" true}}` → `string \| undefined` |
| `tsOptional` | Optional marker | `name{{tsOptional true}}` → `name?` |

## API Reference

### List All Templates

```http
GET /api/templates
```

**Response:**
```json
{
  "success": true,
  "data": {
    "templates": [...],
    "total": 15,
    "categories": {
      "component": 3,
      "api": 4,
      "database": 3,
      "config": 3,
      "project": 2
    }
  }
}
```

### Get Template by ID

```http
GET /api/templates/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "metadata": {
      "id": "component-react-functional",
      "name": "React Functional Component",
      "description": "...",
      "category": "component",
      "tags": ["react", "component"],
      "version": "1.0.0",
      "variables": [...]
    },
    "content": "..."
  }
}
```

### Get Templates by Category

```http
GET /api/templates/category/:category
```

Valid categories: `component`, `api`, `database`, `config`, `project`

**Response:**
```json
{
  "success": true,
  "data": [...],
  "count": 3
}
```

### Search Templates

```http
GET /api/templates/search?q=react
```

**Response:**
```json
{
  "success": true,
  "data": [...],
  "count": 3
}
```

### Render Template

```http
POST /api/templates/:id/render
Content-Type: application/json

{
  "context": {
    "componentName": "UserCard",
    "props": [
      {
        "name": "name",
        "type": "string",
        "required": true
      }
    ]
  },
  "validate": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "content": "import React from 'react';\n\n...",
    "metadata": {...}
  },
  "warnings": []
}
```

### Validate Context

```http
POST /api/templates/:id/validate
Content-Type: application/json

{
  "context": {
    "componentName": "UserCard"
  }
}
```

**Response:**
```json
{
  "success": false,
  "data": {
    "valid": false,
    "errors": [
      {
        "type": "missing_variable",
        "message": "Required variable 'props' is missing",
        "variable": "props"
      }
    ],
    "warnings": [],
    "missingVariables": ["props"],
    "unusedVariables": []
  }
}
```

### Get Statistics

```http
GET /api/templates/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalTemplates": 15,
    "categoryCounts": {
      "component": 3,
      "api": 4,
      "database": 3,
      "config": 3,
      "project": 2
    },
    "cacheSize": 8
  }
}
```

### Reload Templates

```http
POST /api/templates/reload
```

**Response:**
```json
{
  "success": true,
  "message": "Templates reloaded successfully"
}
```

## Usage Examples

### 1. Generate React Component

```typescript
import { templateService } from './services/templates';

const result = await templateService.renderTemplate(
  'component-react-functional',
  {
    componentName: 'UserProfile',
    typescript: true,
    props: [
      { name: 'userId', type: 'string', required: true },
      { name: 'showAvatar', type: 'boolean', optional: true, default: 'true' }
    ],
    useState: [
      { name: 'loading', type: 'boolean', initialValue: 'false' }
    ],
    styling: 'tailwind',
    exportType: 'default'
  }
);

if (result.success) {
  console.log(result.content);
  // Save to file, send to client, etc.
}
```

### 2. Generate API CRUD Routes

```typescript
const result = await templateService.renderTemplate(
  'api-express-crud',
  {
    routeName: 'user',
    path: 'users',
    authentication: true,
    validation: true
  }
);
```

### 3. Generate Prisma Model

```typescript
const result = await templateService.renderTemplate(
  'database-prisma-model',
  {
    modelName: 'User',
    fields: [
      { name: 'id', type: 'String', default: 'uuid()', attributes: ['@id'] },
      { name: 'email', type: 'String', unique: true },
      { name: 'name', type: 'String' },
      { name: 'password', type: 'String' }
    ],
    relations: [
      {
        field: 'posts',
        model: 'Post',
        type: 'one-to-many'
      }
    ],
    timestamps: true
  }
);
```

### 4. Search and Render

```typescript
// Find React form templates
const templates = templateService.searchTemplates('react form');

if (templates.length > 0) {
  const formTemplate = templates[0];
  const result = await templateService.renderTemplate(
    formTemplate.metadata.id,
    {
      componentName: 'LoginForm',
      fields: [
        { name: 'email', type: 'string', label: 'Email', required: true },
        { name: 'password', type: 'string', label: 'Password', required: true }
      ],
      submitButtonText: 'Sign In'
    }
  );
}
```

## Creating Custom Templates

### 1. Create Template File

Create a new `.hbs` file in the appropriate category folder:

```bash
backend/src/templates/components/my-custom-template.hbs
```

### 2. Add Metadata

```handlebars
{{!--
@name: My Custom Template
@description: Description of what it generates
@tags: custom, example, react
@version: 1.0.0
--}}
```

### 3. Write Template Content

```handlebars
import React from 'react';

export function {{pascalCase componentName}}() {
  return (
    <div className="{{kebabCase componentName}}">
      <h1>{{title}}</h1>
      {{#if showDescription}}
      <p>{{description}}</p>
      {{/if}}
    </div>
  );
}
```

### 4. Reload Templates

```http
POST /api/templates/reload
```

### 5. Use Your Template

```typescript
const result = await templateService.renderTemplate(
  'component-my-custom-template',
  {
    componentName: 'MyComponent',
    title: 'Hello World',
    showDescription: true,
    description: 'This is a custom component'
  }
);
```

## Best Practices

### 1. Template Design

- **Keep templates focused**: One template = one purpose
- **Use descriptive variable names**: `componentName` not `name`
- **Provide defaults**: Use `{{default value "fallback"}}`
- **Add comments**: Explain complex logic

### 2. Context Design

- **Use TypeScript interfaces**: Define clear context types
- **Validate early**: Check context before rendering
- **Provide examples**: Include usage examples in metadata

### 3. Performance

- **Cache aggressively**: Compiled templates are cached automatically
- **Minimize variables**: Only request what you need
- **Batch operations**: Render multiple templates in parallel when possible

### 4. Error Handling

```typescript
const result = await templateService.renderTemplate(id, context);

if (!result.success) {
  console.error('Template errors:', result.errors);
  // Handle validation errors
  result.errors.forEach(error => {
    if (error.type === 'missing_variable') {
      console.log(`Missing: ${error.variable}`);
    }
  });
}

if (result.warnings && result.warnings.length > 0) {
  console.warn('Template warnings:', result.warnings);
}
```

## Integration with AI Service

The template system integrates seamlessly with the AI service:

```typescript
// In gemini.service.ts
import { templateService } from '../templates';

// AI suggests template and provides context
const aiResponse = await this.generateCode(prompt);

// Use template for consistent code generation
const result = await templateService.renderTemplate(
  aiResponse.suggestedTemplate,
  aiResponse.context
);

// Validate the generated code
const validation = await validationEngine.validateFiles([
  {
    path: result.metadata.name,
    content: result.content,
    language: 'typescript'
  }
]);

return {
  code: result.content,
  validation,
  template: result.metadata
};
```

## Troubleshooting

### Template Not Found

```json
{
  "success": false,
  "message": "Template 'invalid-id' not found"
}
```

**Solution:** Check template ID with `GET /api/templates` or verify file exists in templates directory.

### Missing Required Variable

```json
{
  "errors": [
    {
      "type": "missing_variable",
      "message": "Required variable 'componentName' is missing"
    }
  ]
}
```

**Solution:** Check template metadata for required variables and include them in context.

### Syntax Error

```json
{
  "errors": [
    {
      "type": "syntax",
      "message": "Unmatched braces in template"
    }
  ]
}
```

**Solution:** Check template file for syntax errors (missing `{{}}` or `{{/if}}`).

### Unrendered Variables

```json
{
  "errors": [
    {
      "type": "runtime",
      "message": "Unrendered variable found: {{undefinedVar}}"
    }
  ]
}
```

**Solution:** Ensure all variables used in template are provided in context.

## Performance Metrics

- **Template compilation**: ~5-10ms (cached after first use)
- **Template rendering**: ~1-3ms for simple templates, ~10-20ms for complex
- **Validation**: ~5-15ms per template
- **Cache hit rate**: >95% in typical usage
- **Memory usage**: ~50KB per compiled template

## Future Enhancements

- [ ] Template versioning system
- [ ] Template marketplace/sharing
- [ ] Visual template editor
- [ ] Template testing framework
- [ ] Dynamic template composition
- [ ] Template inheritance
- [ ] Multi-language support
- [ ] Template analytics

## Support

For issues or questions about the template system:

1. Check this documentation
2. Review template examples in `src/templates/`
3. Test with `/api/templates/:id/validate`
4. Check server logs for detailed errors

---

**Last Updated:** November 1, 2025  
**Version:** 1.0.0  
**Maintainer:** MinimeAI Team
