import { prisma } from '../../config/database';
import { GeminiService } from '../ai/gemini.service';

export interface ComponentGenerationRequest {
  description: string;
  componentType?: string;
  framework?: string;
  styleSystem?: string;
  propsRequirements?: string[];
  accessibility?: boolean;
  responsive?: boolean;
}

export interface GeneratedComponent {
  name: string;
  displayName: string;
  category: string;
  description: string;
  code: string;
  propsSchema: Record<string, unknown>;
  tags: string[];
  dependencies: Array<{
    type: string;
    name: string;
    version?: string;
  }>;
  variants?: Array<{
    name: string;
    displayName: string;
    description: string;
    code: string;
  }>;
}

/**
 * Component Generator Service
 * AI-powered component generation from descriptions
 */
export class ComponentGeneratorService {
  private geminiService: GeminiService;

  constructor() {
    this.geminiService = new GeminiService();
  }

  /**
   * Generate component from description
   */
  async generateComponent(
    request: ComponentGenerationRequest
  ): Promise<GeneratedComponent> {
    const prompt = this.buildGenerationPrompt(request);

    const response = await this.geminiService.analyzeCode(prompt, {
      language: 'typescript',
      framework: request.framework || 'react'
    });

    try {
      const generated = this.parseGeneratedComponent(response.analysis);
      return generated;
    } catch (error) {
      throw new Error(`Failed to parse generated component: ${(error as Error).message}`);
    }
  }

  /**
   * Generate component variant
   */
  async generateVariant(
    componentCode: string,
    variantDescription: string
  ): Promise<{ code: string; name: string; displayName: string; description: string }> {
    const prompt = `
Given the following React component, create a variant based on this description: ${variantDescription}

Original Component:
\`\`\`typescript
${componentCode}
\`\`\`

Generate a variant that:
1. Maintains the same prop interface
2. Modifies styling/behavior as described
3. Follows the same patterns and conventions
4. Is production-ready

Return response in JSON format:
{
  "name": "kebab-case-variant-name",
  "displayName": "Human Readable Variant Name",
  "description": "Brief description of this variant",
  "code": "Complete TypeScript/JSX code for the variant"
}
`;

    const response = await this.geminiService.analyzeCode(prompt, {
      language: 'typescript',
      framework: 'react'
    });

    try {
      const variant = JSON.parse(response.analysis);
      return variant;
    } catch (error) {
      throw new Error('Failed to parse generated variant');
    }
  }

  /**
   * Generate usage examples for component
   */
  async generateExamples(
    componentCode: string,
    propsSchema: Record<string, unknown>
  ): Promise<
    Array<{
      title: string;
      description: string;
      code: string;
      category: string;
    }>
  > {
    const prompt = `
Given the following React component and its props schema, generate 4-6 usage examples.

Component Code:
\`\`\`typescript
${componentCode}
\`\`\`

Props Schema:
${JSON.stringify(propsSchema, null, 2)}

Generate examples for:
1. Basic usage
2. Advanced usage with all props
3. Custom styling example
4. Integration with other components
5. Edge case handling

Each example should be complete and runnable.

Return response in JSON format:
{
  "examples": [
    {
      "title": "Example title",
      "description": "What this example demonstrates",
      "code": "Complete example code",
      "category": "basic|advanced|custom|integration"
    }
  ]
}
`;

    const response = await this.geminiService.analyzeCode(prompt, {
      language: 'typescript',
      framework: 'react'
    });

    try {
      const parsed = JSON.parse(response.analysis);
      return parsed.examples || [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Extract props schema from component code
   */
  async extractPropsSchema(componentCode: string): Promise<Record<string, unknown>> {
    const prompt = `
Analyze the following React component and extract its props interface.

Component Code:
\`\`\`typescript
${componentCode}
\`\`\`

Generate a JSON Schema describing all props:
- Type (string, number, boolean, object, array, etc.)
- Required or optional
- Default values
- Description
- Enum values if applicable

Return response in JSON format:
{
  "propsSchema": {
    "type": "object",
    "properties": {
      "propName": {
        "type": "string",
        "description": "...",
        "default": "...",
        "required": true
      }
    }
  }
}
`;

    const response = await this.geminiService.analyzeCode(prompt, {
      language: 'typescript',
      framework: 'react'
    });

    try {
      const parsed = JSON.parse(response.analysis);
      return parsed.propsSchema || {};
    } catch (error) {
      return {};
    }
  }

  /**
   * Generate component documentation
   */
  async generateDocumentation(
    componentCode: string,
    propsSchema: Record<string, unknown>
  ): Promise<{
    overview: string;
    usage: string;
    props: string;
    examples: string;
  }> {
    const prompt = `
Generate comprehensive documentation for the following React component.

Component Code:
\`\`\`typescript
${componentCode}
\`\`\`

Props Schema:
${JSON.stringify(propsSchema, null, 2)}

Generate markdown documentation with sections:
1. Overview - What the component does
2. Usage - Basic usage instructions
3. Props - Detailed prop descriptions
4. Examples - Code examples

Return response in JSON format:
{
  "overview": "markdown content",
  "usage": "markdown content",
  "props": "markdown content",
  "examples": "markdown content"
}
`;

    const response = await this.geminiService.analyzeCode(prompt, {
      language: 'typescript',
      framework: 'react'
    });

    try {
      const docs = JSON.parse(response.analysis);
      return {
        overview: docs.overview || '',
        usage: docs.usage || '',
        props: docs.props || '',
        examples: docs.examples || ''
      };
    } catch (error) {
      return {
        overview: '',
        usage: '',
        props: '',
        examples: ''
      };
    }
  }

  /**
   * Save generated component to database
   */
  async saveComponent(
    generated: GeneratedComponent,
    createdBy?: string
  ): Promise<string> {
    const component = await prisma.component.create({
      data: {
        name: generated.name,
        displayName: generated.displayName,
        category: generated.category,
        description: generated.description,
        code: generated.code,
        propsSchema: generated.propsSchema as object,
        tags: generated.tags,
        framework: 'react',
        styleSystem: 'tailwind',
        complexity: 'simple',
        createdBy
      }
    });

    // Create variants if provided
    if (generated.variants && generated.variants.length > 0) {
      await Promise.all(
        generated.variants.map((variant, index) =>
          prisma.componentVariant.create({
            data: {
              componentId: component.id,
              name: variant.name,
              displayName: variant.displayName,
              description: variant.description,
              code: variant.code,
              isDefault: index === 0
            }
          })
        )
      );
    }

    // Create dependencies if provided
    if (generated.dependencies && generated.dependencies.length > 0) {
      await Promise.all(
        generated.dependencies.map(dep =>
          prisma.componentDependency.create({
            data: {
              componentId: component.id,
              type: dep.type,
              name: dep.name,
              version: dep.version,
              required: true
            }
          })
        )
      );
    }

    return component.id;
  }

  /**
   * Build generation prompt
   */
  private buildGenerationPrompt(request: ComponentGenerationRequest): string {
    const framework = request.framework || 'react';
    const styleSystem = request.styleSystem || 'tailwind';
    const accessibility = request.accessibility !== false;
    const responsive = request.responsive !== false;

    return `
Generate a ${framework} component based on the following description:

${request.description}

${request.componentType ? `Component Type: ${request.componentType}` : ''}

Requirements:
- Framework: ${framework} with TypeScript
- Styling: ${styleSystem}
- ${accessibility ? 'Include ARIA attributes for accessibility' : ''}
- ${responsive ? 'Fully responsive design' : ''}
${request.propsRequirements ? `- Props: ${request.propsRequirements.join(', ')}` : ''}

Generate a production-ready component with:
1. Clean, typed TypeScript code
2. Proper prop interface with JSDoc comments
3. ${styleSystem} styling
4. Error handling
5. Best practices (memo, useCallback if needed)

Also suggest:
- Component name (kebab-case and PascalCase)
- Category (ui, layout, navigation, forms, data-display, feedback, typography)
- Tags for searchability
- Dependencies (npm packages)
- 2-3 common variants

Return response in JSON format:
{
  "name": "kebab-case-name",
  "displayName": "Component Display Name",
  "category": "ui",
  "description": "Brief description",
  "code": "Complete TypeScript/JSX code",
  "propsSchema": {
    "type": "object",
    "properties": { /* JSON Schema */ }
  },
  "tags": ["tag1", "tag2"],
  "dependencies": [
    { "type": "npm", "name": "package-name", "version": "^1.0.0" }
  ],
  "variants": [
    {
      "name": "variant-name",
      "displayName": "Variant Name",
      "description": "Variant description",
      "code": "Variant code"
    }
  ]
}
`;
  }

  /**
   * Parse generated component from AI response
   */
  private parseGeneratedComponent(response: string): GeneratedComponent {
    // Try to extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      name: parsed.name,
      displayName: parsed.displayName,
      category: parsed.category,
      description: parsed.description,
      code: parsed.code,
      propsSchema: parsed.propsSchema,
      tags: parsed.tags || [],
      dependencies: parsed.dependencies || [],
      variants: parsed.variants || []
    };
  }
}

// Export singleton instance
export const componentGeneratorService = new ComponentGeneratorService();
