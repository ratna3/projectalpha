"use strict";
/**
 * Prompt Templates
 * Centralized prompt engineering templates for different generation types
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PromptTemplates = void 0;
const ai_types_1 = require("../../types/ai.types");
class PromptTemplates {
    constructor() {
        this.templates = new Map();
        this.initializeTemplates();
    }
    initializeTemplates() {
        // React Component Generation Template
        this.templates.set(ai_types_1.GenerationType.COMPONENT, {
            name: 'React Component Generation',
            template: `You are an expert React developer. Generate a production-ready React component based on the following requirements.

**Requirements:**
{{description}}

**Context:**
{{context}}

**Instructions:**
1. Use TypeScript with proper type definitions
2. Use React 18+ with hooks (no class components)
3. Follow React best practices and naming conventions
4. Use TailwindCSS for styling
5. Include proper prop types and interfaces
6. Add comments for complex logic
7. Make it responsive and accessible

**Output Format:**
Return your response as a JSON object with the following structure:
\`\`\`json
{
  "files": [
    {
      "path": "src/components/ComponentName.tsx",
      "content": "// Full component code here",
      "language": "typescript",
      "description": "Brief description"
    }
  ],
  "dependencies": {
    "npm": ["package-name"],
    "types": ["@types/package-name"]
  },
  "instructions": ["Step-by-step setup instructions"],
  "explanation": "Brief explanation of the implementation"
}
\`\`\`

Generate the component now:`,
            variables: ['description', 'context'],
            description: 'Template for generating React components',
        });
        // API Endpoint Generation Template
        this.templates.set(ai_types_1.GenerationType.API_ENDPOINT, {
            name: 'API Endpoint Generation',
            template: `You are an expert backend developer. Generate a production-ready API endpoint based on the following requirements.

**Requirements:**
{{description}}

**Context:**
{{context}}

**Instructions:**
1. Use Express.js with TypeScript
2. Include proper request validation
3. Implement error handling
4. Follow RESTful conventions
5. Add authentication middleware if needed
6. Include Prisma ORM for database operations
7. Add proper TypeScript types

**Output Format:**
Return your response as a JSON object with the following structure:
\`\`\`json
{
  "files": [
    {
      "path": "src/routes/routeName.ts",
      "content": "// Route definition code",
      "language": "typescript",
      "description": "Route handlers"
    },
    {
      "path": "src/controllers/controllerName.ts",
      "content": "// Controller logic",
      "language": "typescript",
      "description": "Business logic"
    }
  ],
  "dependencies": {
    "npm": ["package-name"],
    "types": ["@types/package-name"]
  },
  "instructions": ["Setup instructions"],
  "explanation": "Implementation explanation"
}
\`\`\`

Generate the endpoint now:`,
            variables: ['description', 'context'],
            description: 'Template for generating API endpoints',
        });
        // Database Schema Generation Template
        this.templates.set(ai_types_1.GenerationType.DATABASE_SCHEMA, {
            name: 'Database Schema Generation',
            template: `You are an expert database architect. Generate a Prisma schema based on the following requirements.

**Requirements:**
{{description}}

**Context:**
{{context}}

**Instructions:**
1. Use Prisma schema syntax
2. Define proper relationships (one-to-many, many-to-many)
3. Include appropriate indexes
4. Add validation constraints
5. Use proper field types
6. Include timestamps (createdAt, updatedAt)
7. Follow naming conventions

**Output Format:**
Return your response as a JSON object with the following structure:
\`\`\`json
{
  "files": [
    {
      "path": "prisma/schema.prisma",
      "content": "// Prisma schema code",
      "language": "prisma",
      "description": "Database schema"
    }
  ],
  "dependencies": {},
  "instructions": [
    "Run: npx prisma generate",
    "Run: npx prisma migrate dev --name migration_name"
  ],
  "explanation": "Schema design explanation"
}
\`\`\`

Generate the schema now:`,
            variables: ['description', 'context'],
            description: 'Template for generating database schemas',
        });
        // TypeScript Types Generation Template
        this.templates.set(ai_types_1.GenerationType.TYPESCRIPT_TYPES, {
            name: 'TypeScript Types Generation',
            template: `You are an expert TypeScript developer. Generate type definitions based on the following requirements.

**Requirements:**
{{description}}

**Context:**
{{context}}

**Instructions:**
1. Use TypeScript interfaces and types
2. Make types reusable and composable
3. Use proper generics where applicable
4. Add JSDoc comments
5. Follow TypeScript best practices
6. Include utility types if needed

**Output Format:**
Return your response as a JSON object with the following structure:
\`\`\`json
{
  "files": [
    {
      "path": "src/types/typeName.ts",
      "content": "// TypeScript type definitions",
      "language": "typescript",
      "description": "Type definitions"
    }
  ],
  "dependencies": {},
  "instructions": ["Usage instructions"],
  "explanation": "Type system explanation"
}
\`\`\`

Generate the types now:`,
            variables: ['description', 'context'],
            description: 'Template for generating TypeScript types',
        });
        // Full-Stack Feature Generation Template
        this.templates.set(ai_types_1.GenerationType.FULL_STACK, {
            name: 'Full-Stack Feature Generation',
            template: `You are an expert full-stack developer. Generate a complete full-stack feature based on the following requirements.

**Requirements:**
{{description}}

**Context:**
{{context}}

**Instructions:**
1. Generate frontend components (React + TypeScript + TailwindCSS)
2. Generate backend API endpoints (Express + TypeScript)
3. Generate database schema (Prisma)
4. Include all necessary types
5. Add proper error handling
6. Follow best practices
7. Make it production-ready

**Output Format:**
Return your response as a JSON object with the following structure:
\`\`\`json
{
  "files": [
    {
      "path": "frontend/src/components/...",
      "content": "// Frontend code",
      "language": "typescript",
      "description": "Frontend component"
    },
    {
      "path": "backend/src/routes/...",
      "content": "// Backend route",
      "language": "typescript",
      "description": "API endpoint"
    },
    {
      "path": "backend/prisma/schema.prisma",
      "content": "// Schema addition",
      "language": "prisma",
      "description": "Database model"
    }
  ],
  "dependencies": {
    "npm": ["required packages"],
    "types": ["type packages"]
  },
  "instructions": [
    "Step 1: Install dependencies",
    "Step 2: Run migrations",
    "Step 3: Start servers"
  ],
  "explanation": "Complete feature explanation"
}
\`\`\`

Generate the full-stack feature now:`,
            variables: ['description', 'context'],
            description: 'Template for generating complete full-stack features',
        });
        // Styles Generation Template
        this.templates.set(ai_types_1.GenerationType.STYLES, {
            name: 'TailwindCSS Styles Generation',
            template: `You are an expert in TailwindCSS and modern web design. Generate styling based on the following requirements.

**Requirements:**
{{description}}

**Context:**
{{context}}

**Instructions:**
1. Use TailwindCSS utility classes
2. Make designs responsive (mobile-first)
3. Follow accessibility guidelines
4. Use consistent spacing and colors
5. Add hover/focus states
6. Consider dark mode if applicable

**Output Format:**
Return your response as a JSON object with the following structure:
\`\`\`json
{
  "files": [
    {
      "path": "src/styles/custom.css",
      "content": "/* Custom CSS if needed */",
      "language": "css",
      "description": "Custom styles"
    }
  ],
  "dependencies": {},
  "instructions": ["Styling implementation guide"],
  "explanation": "Design decisions explanation"
}
\`\`\`

Generate the styles now:`,
            variables: ['description', 'context'],
            description: 'Template for generating TailwindCSS styles',
        });
    }
    /**
     * Get a template by generation type
     */
    getTemplate(type) {
        const template = this.templates.get(type);
        if (!template) {
            throw new Error(`Template not found for generation type: ${type}`);
        }
        return template;
    }
    /**
     * Fill a template with variables
     */
    fillTemplate(template, variables) {
        let filledTemplate = template.template;
        // Replace each variable placeholder with its value
        template.variables.forEach((variable) => {
            const placeholder = `{{${variable}}}`;
            const value = variables[variable] || '';
            filledTemplate = filledTemplate.replace(new RegExp(placeholder, 'g'), value);
        });
        return filledTemplate;
    }
    /**
     * List all available templates
     */
    listTemplates() {
        return Array.from(this.templates.values());
    }
}
exports.PromptTemplates = PromptTemplates;
//# sourceMappingURL=index.js.map