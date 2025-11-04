import { prisma } from '../../config/database';

export interface CustomizationOptions {
  props?: Record<string, unknown>;
  theme?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    background?: string;
    text?: string;
  };
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: string;
  className?: string;
}

export interface CustomizedComponent {
  code: string;
  props: Record<string, unknown>;
  appliedCustomizations: string[];
}

/**
 * Component Customization Service
 * Handles component prop customization and theming
 */
export class ComponentCustomizationService {
  /**
   * Customize component with provided options
   */
  async customizeComponent(
    componentId: string,
    options: CustomizationOptions
  ): Promise<CustomizedComponent> {
    const component = await prisma.component.findUnique({
      where: { id: componentId }
    });

    if (!component) {
      throw new Error('Component not found');
    }

    let code = component.code;
    const appliedCustomizations: string[] = [];

    // Apply theme customization
    if (options.theme) {
      code = this.applyTheme(code, options.theme);
      appliedCustomizations.push('theme');
    }

    // Apply size customization
    if (options.size) {
      code = this.applySize(code, options.size);
      appliedCustomizations.push('size');
    }

    // Apply className customization
    if (options.className) {
      code = this.applyClassName(code, options.className);
      appliedCustomizations.push('className');
    }

    return {
      code,
      props: options.props || {},
      appliedCustomizations
    };
  }

  /**
   * Save customized component to user library
   */
  async saveToUserLibrary(
    userId: string,
    componentId: string,
    customization: CustomizationOptions,
    customName?: string,
    projectId?: string
  ): Promise<string> {
    const customized = await this.customizeComponent(componentId, customization);

    const userComponent = await prisma.userComponentLibrary.create({
      data: {
        userId,
        componentId,
        customName,
        customProps: customization.props as object,
        customCode: customized.code,
        projectId
      }
    });

    return userComponent.id;
  }

  /**
   * Get user's customized components
   */
  async getUserComponents(
    userId: string,
    projectId?: string
  ): Promise<
    Array<{
      id: string;
      componentId: string;
      customName?: string;
      customProps?: Record<string, unknown>;
      isFavorite: boolean;
      usageCount: number;
      component: {
        name: string;
        displayName: string;
        category: string;
      };
    }>
  > {
    const components = await prisma.userComponentLibrary.findMany({
      where: {
        userId,
        ...(projectId && { projectId })
      },
      include: {
        component: {
          select: {
            name: true,
            displayName: true,
            category: true
          }
        }
      },
      orderBy: [{ isFavorite: 'desc' }, { lastUsed: 'desc' }]
    });

    return components.map(c => ({
      id: c.id,
      componentId: c.componentId,
      customName: c.customName || undefined,
      customProps: c.customProps as Record<string, unknown> | undefined,
      isFavorite: c.isFavorite,
      usageCount: c.usageCount,
      component: c.component
    }));
  }

  /**
   * Toggle favorite status
   */
  async toggleFavorite(userComponentId: string, isFavorite: boolean): Promise<void> {
    await prisma.userComponentLibrary.update({
      where: { id: userComponentId },
      data: { isFavorite }
    });
  }

  /**
   * Increment usage count
   */
  async incrementUsage(userComponentId: string): Promise<void> {
    await prisma.userComponentLibrary.update({
      where: { id: userComponentId },
      data: {
        usageCount: { increment: 1 },
        lastUsed: new Date()
      }
    });
  }

  /**
   * Apply theme to component code
   */
  private applyTheme(
    code: string,
    theme: NonNullable<CustomizationOptions['theme']>
  ): string {
    let modifiedCode = code;

    // Replace color classes with theme colors
    const colorMap: Record<string, string> = {
      primary: theme.primary || 'blue-600',
      secondary: theme.secondary || 'gray-600',
      accent: theme.accent || 'purple-600',
      background: theme.background || 'white',
      text: theme.text || 'gray-900'
    };

    // Replace Tailwind color classes
    for (const [key, value] of Object.entries(colorMap)) {
      // Background colors
      modifiedCode = modifiedCode.replace(
        new RegExp(`bg-${key}-\\d+`, 'g'),
        `bg-${value}`
      );

      // Text colors
      modifiedCode = modifiedCode.replace(
        new RegExp(`text-${key}-\\d+`, 'g'),
        `text-${value}`
      );

      // Border colors
      modifiedCode = modifiedCode.replace(
        new RegExp(`border-${key}-\\d+`, 'g'),
        `border-${value}`
      );
    }

    return modifiedCode;
  }

  /**
   * Apply size modifications
   */
  private applySize(code: string, size: NonNullable<CustomizationOptions['size']>): string {
    const sizeClasses: Record<string, Record<string, string>> = {
      xs: {
        padding: 'p-1',
        text: 'text-xs',
        height: 'h-6',
        width: 'w-6'
      },
      sm: {
        padding: 'p-2',
        text: 'text-sm',
        height: 'h-8',
        width: 'w-8'
      },
      md: {
        padding: 'p-3',
        text: 'text-base',
        height: 'h-10',
        width: 'w-10'
      },
      lg: {
        padding: 'p-4',
        text: 'text-lg',
        height: 'h-12',
        width: 'w-12'
      },
      xl: {
        padding: 'p-5',
        text: 'text-xl',
        height: 'h-14',
        width: 'w-14'
      }
    };

    const classes = sizeClasses[size];
    let modifiedCode = code;

    // Replace padding classes
    modifiedCode = modifiedCode.replace(/p-\d+/g, classes.padding);

    // Replace text size classes
    modifiedCode = modifiedCode.replace(/text-(xs|sm|base|lg|xl|2xl)/g, classes.text);

    return modifiedCode;
  }

  /**
   * Apply custom className
   */
  private applyClassName(code: string, className: string): string {
    // Find className prop in component and add custom classes
    const classNameMatch = code.match(/className=["']([^"']+)["']/);

    if (classNameMatch) {
      const existingClasses = classNameMatch[1];
      const newClasses = `${existingClasses} ${className}`;
      return code.replace(classNameMatch[0], `className="${newClasses}"`);
    } else {
      // Add className if it doesn't exist
      // Find the opening tag and add className
      const tagMatch = code.match(/<(\w+)(\s+[^>]*)?>/);
      if (tagMatch) {
        const tag = tagMatch[0];
        const newTag = tag.replace('>', ` className="${className}">`);
        return code.replace(tag, newTag);
      }
    }

    return code;
  }

  /**
   * Generate prop customization options
   */
  async getCustomizationOptions(componentId: string): Promise<{
    props: Record<string, unknown>;
    themes: string[];
    sizes: string[];
    variants: Array<{ id: string; name: string }>;
  }> {
    const component = await prisma.component.findUnique({
      where: { id: componentId },
      include: {
        variants: {
          select: {
            id: true,
            name: true,
            displayName: true
          }
        }
      }
    });

    if (!component) {
      throw new Error('Component not found');
    }

    return {
      props: component.propsSchema as Record<string, unknown>,
      themes: ['default', 'dark', 'light', 'ocean', 'forest', 'sunset'],
      sizes: ['xs', 'sm', 'md', 'lg', 'xl'],
      variants: component.variants.map(v => ({
        id: v.id,
        name: v.displayName
      }))
    };
  }
}

// Export singleton instance
export const componentCustomizationService = new ComponentCustomizationService();
