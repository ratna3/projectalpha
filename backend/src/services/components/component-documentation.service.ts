import { prisma } from '../../config/database';

export interface ComponentDocumentation {
  overview: string;
  installation: string;
  usage: string;
  props: PropDocumentation[];
  examples: ExampleDocumentation[];
  variants: VariantDocumentation[];
  accessibility: string;
  dependencies: string[];
}

export interface PropDocumentation {
  name: string;
  type: string;
  description: string;
  required: boolean;
  defaultValue?: string;
  example?: string;
}

export interface ExampleDocumentation {
  title: string;
  description: string;
  code: string;
  category: string;
}

export interface VariantDocumentation {
  name: string;
  displayName: string;
  description: string;
  previewCode: string;
}

/**
 * Component Documentation Service
 * Auto-generates comprehensive documentation from component code
 */
export class ComponentDocumentationService {
  /**
   * Generate complete documentation for component
   */
  async generateDocumentation(componentId: string): Promise<ComponentDocumentation> {
    const component = await prisma.component.findUnique({
      where: { id: componentId },
      include: {
        variants: true,
        examples: {
          orderBy: { order: 'asc' }
        },
        dependencies: true
      }
    });

    if (!component) {
      throw new Error('Component not found');
    }

    const props = this.extractPropsDocumentation(component.propsSchema as Record<string, unknown>);
    const overview = this.generateOverview(component);
    const installation = this.generateInstallation(component.dependencies);
    const usage = this.generateUsage(component.code, component.name);
    const examples = this.formatExamples(component.examples);
    const variants = this.formatVariants(component.variants);
    const accessibility = this.extractAccessibilityInfo(component.code);
    const dependencies = component.dependencies.map(d => `${d.name}${d.version ? `@${d.version}` : ''}`);

    return {
      overview,
      installation,
      usage,
      props,
      examples,
      variants,
      accessibility,
      dependencies
    };
  }

  /**
   * Generate markdown documentation
   */
  async generateMarkdown(componentId: string): Promise<string> {
    const docs = await this.generateDocumentation(componentId);
    const component = await prisma.component.findUnique({
      where: { id: componentId }
    });

    if (!component) {
      throw new Error('Component not found');
    }

    return `
# ${component.displayName}

${docs.overview}

## Installation

${docs.installation}

## Usage

${docs.usage}

## Props

${this.formatPropsTable(docs.props)}

${docs.examples.length > 0 ? `## Examples\n\n${this.formatExamplesMarkdown(docs.examples)}` : ''}

${docs.variants.length > 0 ? `## Variants\n\n${this.formatVariantsMarkdown(docs.variants)}` : ''}

${docs.accessibility ? `## Accessibility\n\n${docs.accessibility}` : ''}

${docs.dependencies.length > 0 ? `## Dependencies\n\n${docs.dependencies.map(d => `- ${d}`).join('\n')}` : ''}
`.trim();
  }

  /**
   * Extract props documentation from schema
   */
  private extractPropsDocumentation(
    propsSchema: Record<string, unknown>
  ): PropDocumentation[] {
    const props: PropDocumentation[] = [];

    if (propsSchema.properties && typeof propsSchema.properties === 'object') {
      const properties = propsSchema.properties as Record<string, any>;
      const required = (propsSchema.required as string[]) || [];

      for (const [name, schema] of Object.entries(properties)) {
        props.push({
          name,
          type: this.formatPropType(schema.type, schema.enum),
          description: schema.description || '',
          required: required.includes(name),
          defaultValue: schema.default?.toString(),
          example: schema.example?.toString()
        });
      }
    }

    return props;
  }

  /**
   * Generate overview section
   */
  private generateOverview(component: any): string {
    return `
${component.description}

**Category:** ${component.category}  
**Framework:** ${component.framework}  
**Styling:** ${component.styleSystem}  
**Complexity:** ${component.complexity}
`.trim();
  }

  /**
   * Generate installation instructions
   */
  private generateInstallation(dependencies: any[]): string {
    const npmDeps = dependencies.filter(d => d.type === 'npm');

    if (npmDeps.length === 0) {
      return 'No additional dependencies required.';
    }

    const packages = npmDeps.map(d => `${d.name}${d.version ? `@${d.version}` : ''}`).join(' ');

    return `
\`\`\`bash
npm install ${packages}
\`\`\`

or

\`\`\`bash
yarn add ${packages}
\`\`\`
`.trim();
  }

  /**
   * Generate usage example
   */
  private generateUsage(code: string, componentName: string): string {
    const pascalName = this.toPascalCase(componentName);

    return `
\`\`\`tsx
import { ${pascalName} } from './components/${componentName}';

function App() {
  return (
    <${pascalName} />
  );
}
\`\`\`
`.trim();
  }

  /**
   * Format examples
   */
  private formatExamples(examples: any[]): ExampleDocumentation[] {
    return examples.map(ex => ({
      title: ex.title,
      description: ex.description || '',
      code: ex.code,
      category: ex.category
    }));
  }

  /**
   * Format variants
   */
  private formatVariants(variants: any[]): VariantDocumentation[] {
    return variants.map(v => ({
      name: v.name,
      displayName: v.displayName,
      description: v.description || '',
      previewCode: this.generateVariantPreview(v.code)
    }));
  }

  /**
   * Extract accessibility information
   */
  private extractAccessibilityInfo(code: string): string {
    const features: string[] = [];

    if (code.includes('aria-')) {
      features.push('✅ ARIA attributes included');
    }

    if (code.includes('role=')) {
      features.push('✅ Semantic roles defined');
    }

    if (code.includes('alt=') || code.includes('alt={')) {
      features.push('✅ Alternative text provided');
    }

    if (code.includes('tabIndex') || code.includes('tabindex')) {
      features.push('✅ Keyboard navigation supported');
    }

    if (features.length === 0) {
      return 'No specific accessibility features detected. Please review and add ARIA attributes as needed.';
    }

    return features.join('\n');
  }

  /**
   * Format props as markdown table
   */
  private formatPropsTable(props: PropDocumentation[]): string {
    if (props.length === 0) {
      return 'No props defined.';
    }

    const rows = props.map(
      p =>
        `| ${p.name} | \`${p.type}\` | ${p.description} | ${p.required ? '✅' : '❌'} | ${p.defaultValue || '-'} |`
    );

    return `
| Name | Type | Description | Required | Default |
|------|------|-------------|----------|---------|
${rows.join('\n')}
`.trim();
  }

  /**
   * Format examples as markdown
   */
  private formatExamplesMarkdown(examples: ExampleDocumentation[]): string {
    return examples
      .map(
        ex => `
### ${ex.title}

${ex.description}

\`\`\`tsx
${ex.code}
\`\`\`
`.trim()
      )
      .join('\n\n');
  }

  /**
   * Format variants as markdown
   */
  private formatVariantsMarkdown(variants: VariantDocumentation[]): string {
    return variants
      .map(
        v => `
### ${v.displayName}

${v.description}

\`\`\`tsx
${v.previewCode}
\`\`\`
`.trim()
      )
      .join('\n\n');
  }

  /**
   * Generate variant preview code
   */
  private generateVariantPreview(variantCode: string): string {
    const componentName = this.extractComponentName(variantCode);

    return `
<${componentName} />
`.trim();
  }

  /**
   * Format prop type
   */
  private formatPropType(type: string | string[], enumValues?: string[]): string {
    if (enumValues && enumValues.length > 0) {
      return enumValues.map(v => `"${v}"`).join(' | ');
    }

    if (Array.isArray(type)) {
      return type.join(' | ');
    }

    return type;
  }

  /**
   * Extract component name from code
   */
  private extractComponentName(code: string): string {
    const functionMatch = code.match(/(?:export\s+(?:default\s+)?)?function\s+(\w+)/);
    if (functionMatch) {
      return functionMatch[1];
    }

    const constMatch = code.match(/(?:export\s+)?const\s+(\w+)\s*[:=]/);
    if (constMatch) {
      return constMatch[1];
    }

    return 'Component';
  }

  /**
   * Convert to PascalCase
   */
  private toPascalCase(str: string): string {
    return str
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');
  }
}

// Export singleton instance
export const componentDocumentationService = new ComponentDocumentationService();
