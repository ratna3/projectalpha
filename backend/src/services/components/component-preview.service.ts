import { prisma } from '../../config/database';
import crypto from 'crypto';

export interface PreviewRequest {
  componentId: string;
  variantId?: string;
  props?: Record<string, unknown>;
  theme?: 'light' | 'dark';
  viewport?: 'mobile' | 'tablet' | 'desktop';
}

export interface PreviewResult {
  html: string;
  css: string;
  js: string;
  previewUrl?: string;
  thumbnail?: string;
}

/**
 * Component Preview Service
 * Generates live previews of components
 */
export class ComponentPreviewService {
  /**
   * Generate component preview
   */
  async generatePreview(request: PreviewRequest): Promise<PreviewResult> {
    const component = await prisma.component.findUnique({
      where: { id: request.componentId },
      include: {
        variants: true,
        dependencies: true
      }
    });

    if (!component) {
      throw new Error('Component not found');
    }

    let code = component.code;

    // Use variant code if specified
    if (request.variantId) {
      const variant = component.variants.find(v => v.id === request.variantId);
      if (variant) {
        code = variant.code;
      }
    }

    // Build preview HTML
    const html = this.buildPreviewHTML(
      code,
      request.props || {},
      request.theme || 'light',
      request.viewport || 'desktop',
      component.dependencies
    );

    // Generate CSS
    const css = this.buildPreviewCSS(request.theme || 'light');

    // Generate JS bundle
    const js = this.buildPreviewJS(code, request.props || {});

    return {
      html,
      css,
      js
    };
  }

  /**
   * Generate preview for variant
   */
  async generateVariantPreview(variantId: string): Promise<PreviewResult> {
    const variant = await prisma.componentVariant.findUnique({
      where: { id: variantId },
      include: {
        component: {
          include: {
            dependencies: true
          }
        }
      }
    });

    if (!variant) {
      throw new Error('Variant not found');
    }

    const html = this.buildPreviewHTML(
      variant.code,
      {},
      'light',
      'desktop',
      variant.component.dependencies
    );

    const css = this.buildPreviewCSS('light');
    const js = this.buildPreviewJS(variant.code, {});

    return {
      html,
      css,
      js
    };
  }

  /**
   * Generate thumbnail for component
   */
  async generateThumbnail(componentId: string): Promise<string> {
    // In production, this would use a headless browser to capture screenshot
    // For now, return a placeholder hash
    const hash = crypto.createHash('md5').update(componentId).digest('hex');
    return `/thumbnails/${hash}.png`;
  }

  /**
   * Build preview HTML
   */
  private buildPreviewHTML(
    code: string,
    props: Record<string, unknown>,
    theme: 'light' | 'dark',
    viewport: 'mobile' | 'tablet' | 'desktop',
    dependencies: any[]
  ): string {
    const componentName = this.extractComponentName(code);
    const propsString = JSON.stringify(props);

    // Build dependency imports
    const imports = dependencies
      .filter(d => d.type === 'npm')
      .map(d => `import '${d.name}';`)
      .join('\n');

    return `
<!DOCTYPE html>
<html lang="en" class="${theme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Component Preview</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body {
      margin: 0;
      padding: 20px;
      background: ${theme === 'dark' ? '#1a1a1a' : '#ffffff'};
      color: ${theme === 'dark' ? '#ffffff' : '#000000'};
    }
    .preview-container {
      max-width: ${this.getViewportWidth(viewport)};
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  
  <script type="module">
    import React from 'https://esm.sh/react@18';
    import ReactDOM from 'https://esm.sh/react-dom@18/client';
    ${imports}
    
    ${code}
    
    const props = ${propsString};
    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(React.createElement(${componentName}, props));
  </script>
</body>
</html>
`.trim();
  }

  /**
   * Build preview CSS
   */
  private buildPreviewCSS(theme: 'light' | 'dark'): string {
    return `
:root {
  --bg-color: ${theme === 'dark' ? '#1a1a1a' : '#ffffff'};
  --text-color: ${theme === 'dark' ? '#ffffff' : '#000000'};
  --border-color: ${theme === 'dark' ? '#333333' : '#e5e7eb'};
}

body {
  background: var(--bg-color);
  color: var(--text-color);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

* {
  box-sizing: border-box;
}
`.trim();
  }

  /**
   * Build preview JavaScript
   */
  private buildPreviewJS(code: string, props: Record<string, unknown>): string {
    const componentName = this.extractComponentName(code);

    return `
import React from 'react';
import ReactDOM from 'react-dom/client';

${code}

const props = ${JSON.stringify(props, null, 2)};
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(${componentName}, props));
`.trim();
  }

  /**
   * Extract component name from code
   */
  private extractComponentName(code: string): string {
    // Try to extract from function/const declaration
    const functionMatch = code.match(/(?:export\s+(?:default\s+)?)?function\s+(\w+)/);
    if (functionMatch) {
      return functionMatch[1];
    }

    const constMatch = code.match(/(?:export\s+)?const\s+(\w+)\s*[:=]/);
    if (constMatch) {
      return constMatch[1];
    }

    // Default fallback
    return 'Component';
  }

  /**
   * Get viewport width
   */
  private getViewportWidth(viewport: 'mobile' | 'tablet' | 'desktop'): string {
    switch (viewport) {
      case 'mobile':
        return '375px';
      case 'tablet':
        return '768px';
      case 'desktop':
      default:
        return '1200px';
    }
  }

  /**
   * Get preview cache key
   */
  getPreviewCacheKey(request: PreviewRequest): string {
    const key = JSON.stringify({
      componentId: request.componentId,
      variantId: request.variantId,
      props: request.props,
      theme: request.theme,
      viewport: request.viewport
    });
    return crypto.createHash('sha256').update(key).digest('hex');
  }
}

// Export singleton instance
export const componentPreviewService = new ComponentPreviewService();
