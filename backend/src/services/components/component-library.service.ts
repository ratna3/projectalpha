import { prisma } from '../../config/database';

export interface ComponentFilter {
  category?: string;
  framework?: string;
  styleSystem?: string;
  complexity?: string;
  tags?: string[];
  search?: string;
  isPublic?: boolean;
  isDefault?: boolean;
}

export interface ComponentCreateInput {
  name: string;
  displayName: string;
  category: string;
  description: string;
  code: string;
  propsSchema: Record<string, unknown>;
  tags?: string[];
  thumbnail?: string;
  framework?: string;
  styleSystem?: string;
  complexity?: string;
  isPublic?: boolean;
  createdBy?: string;
}

export interface ComponentWithDetails {
  id: string;
  name: string;
  displayName: string;
  category: string;
  description: string;
  code: string;
  propsSchema: Record<string, unknown>;
  tags: string[];
  thumbnail?: string;
  framework: string;
  styleSystem: string;
  complexity: string;
  usage: number;
  variants: Array<{
    id: string;
    name: string;
    displayName: string;
    description?: string;
    isDefault: boolean;
  }>;
  examples: Array<{
    id: string;
    title: string;
    category: string;
  }>;
  dependencies: Array<{
    type: string;
    name: string;
    version?: string;
    required: boolean;
  }>;
}

/**
 * Component Library Service
 * Manages component CRUD operations, search, and filtering
 */
export class ComponentLibraryService {
  /**
   * List components with filtering
   */
  async listComponents(
    filter: ComponentFilter = {},
    limit: number = 50,
    offset: number = 0
  ): Promise<{ components: ComponentWithDetails[]; total: number }> {
    const where: any = {};

    if (filter.category) {
      where.category = filter.category;
    }

    if (filter.framework) {
      where.framework = filter.framework;
    }

    if (filter.styleSystem) {
      where.styleSystem = filter.styleSystem;
    }

    if (filter.complexity) {
      where.complexity = filter.complexity;
    }

    if (filter.isPublic !== undefined) {
      where.isPublic = filter.isPublic;
    }

    if (filter.isDefault !== undefined) {
      where.isDefault = filter.isDefault;
    }

    if (filter.tags && filter.tags.length > 0) {
      where.tags = {
        hasSome: filter.tags
      };
    }

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { displayName: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
        { tags: { hasSome: [filter.search] } }
      ];
    }

    const [components, total] = await Promise.all([
      prisma.component.findMany({
        where,
        include: {
          variants: {
            select: {
              id: true,
              name: true,
              displayName: true,
              description: true,
              isDefault: true
            }
          },
          examples: {
            select: {
              id: true,
              title: true,
              category: true
            },
            orderBy: { order: 'asc' }
          },
          dependencies: {
            select: {
              type: true,
              name: true,
              version: true,
              required: true
            }
          }
        },
        skip: offset,
        take: limit,
        orderBy: [{ isDefault: 'desc' }, { usage: 'desc' }, { createdAt: 'desc' }]
      }),
      prisma.component.count({ where })
    ]);

    return {
      components: components.map(c => this.toComponentWithDetails(c)),
      total
    };
  }

  /**
   * Get component by ID
   */
  async getComponent(componentId: string): Promise<ComponentWithDetails | null> {
    const component = await prisma.component.findUnique({
      where: { id: componentId },
      include: {
        variants: {
          select: {
            id: true,
            name: true,
            displayName: true,
            description: true,
            isDefault: true
          }
        },
        examples: {
          select: {
            id: true,
            title: true,
            category: true
          },
          orderBy: { order: 'asc' }
        },
        dependencies: {
          select: {
            type: true,
            name: true,
            version: true,
            required: true
          }
        }
      }
    });

    if (!component) {
      return null;
    }

    // Increment usage count
    await prisma.component.update({
      where: { id: componentId },
      data: { usage: { increment: 1 } }
    });

    return this.toComponentWithDetails(component);
  }

  /**
   * Create new component
   */
  async createComponent(input: ComponentCreateInput): Promise<string> {
    const component = await prisma.component.create({
      data: {
        name: input.name,
        displayName: input.displayName,
        category: input.category,
        description: input.description,
        code: input.code,
        propsSchema: input.propsSchema as object,
        tags: input.tags || [],
        thumbnail: input.thumbnail,
        framework: input.framework || 'react',
        styleSystem: input.styleSystem || 'tailwind',
        complexity: input.complexity || 'simple',
        isPublic: input.isPublic !== undefined ? input.isPublic : true,
        createdBy: input.createdBy
      }
    });

    return component.id;
  }

  /**
   * Update component
   */
  async updateComponent(
    componentId: string,
    updates: Partial<ComponentCreateInput>
  ): Promise<void> {
    const data: any = {};

    if (updates.name) data.name = updates.name;
    if (updates.displayName) data.displayName = updates.displayName;
    if (updates.category) data.category = updates.category;
    if (updates.description) data.description = updates.description;
    if (updates.code) data.code = updates.code;
    if (updates.propsSchema) data.propsSchema = updates.propsSchema;
    if (updates.tags) data.tags = updates.tags;
    if (updates.thumbnail !== undefined) data.thumbnail = updates.thumbnail;
    if (updates.framework) data.framework = updates.framework;
    if (updates.styleSystem) data.styleSystem = updates.styleSystem;
    if (updates.complexity) data.complexity = updates.complexity;
    if (updates.isPublic !== undefined) data.isPublic = updates.isPublic;

    await prisma.component.update({
      where: { id: componentId },
      data
    });
  }

  /**
   * Delete component
   */
  async deleteComponent(componentId: string): Promise<void> {
    await prisma.component.delete({
      where: { id: componentId }
    });
  }

  /**
   * Get component categories
   */
  async getCategories(): Promise<Array<{ category: string; count: number }>> {
    const categories = await prisma.component.groupBy({
      by: ['category'],
      _count: {
        id: true
      },
      where: {
        isPublic: true
      }
    });

    return categories.map(c => ({
      category: c.category,
      count: c._count.id
    }));
  }

  /**
   * Search components by text
   */
  async searchComponents(
    query: string,
    limit: number = 20
  ): Promise<ComponentWithDetails[]> {
    const components = await prisma.component.findMany({
      where: {
        isPublic: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { displayName: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { tags: { hasSome: [query] } }
        ]
      },
      include: {
        variants: {
          select: {
            id: true,
            name: true,
            displayName: true,
            description: true,
            isDefault: true
          }
        },
        examples: {
          select: {
            id: true,
            title: true,
            category: true
          }
        },
        dependencies: {
          select: {
            type: true,
            name: true,
            version: true,
            required: true
          }
        }
      },
      take: limit,
      orderBy: { usage: 'desc' }
    });

    return components.map(c => this.toComponentWithDetails(c));
  }

  /**
   * Get popular components
   */
  async getPopularComponents(limit: number = 10): Promise<ComponentWithDetails[]> {
    const components = await prisma.component.findMany({
      where: {
        isPublic: true
      },
      include: {
        variants: {
          select: {
            id: true,
            name: true,
            displayName: true,
            description: true,
            isDefault: true
          }
        },
        examples: {
          select: {
            id: true,
            title: true,
            category: true
          }
        },
        dependencies: {
          select: {
            type: true,
            name: true,
            version: true,
            required: true
          }
        }
      },
      take: limit,
      orderBy: { usage: 'desc' }
    });

    return components.map(c => this.toComponentWithDetails(c));
  }

  /**
   * Get component statistics
   */
  async getStatistics(): Promise<{
    totalComponents: number;
    categories: number;
    frameworks: number;
    totalUsage: number;
  }> {
    const [totalComponents, categories, frameworks, usageData] = await Promise.all([
      prisma.component.count({ where: { isPublic: true } }),
      prisma.component.groupBy({
        by: ['category'],
        where: { isPublic: true }
      }),
      prisma.component.groupBy({
        by: ['framework'],
        where: { isPublic: true }
      }),
      prisma.component.aggregate({
        _sum: {
          usage: true
        },
        where: { isPublic: true }
      })
    ]);

    return {
      totalComponents,
      categories: categories.length,
      frameworks: frameworks.length,
      totalUsage: usageData._sum.usage || 0
    };
  }

  /**
   * Convert database model to ComponentWithDetails
   */
  private toComponentWithDetails(component: any): ComponentWithDetails {
    return {
      id: component.id,
      name: component.name,
      displayName: component.displayName,
      category: component.category,
      description: component.description,
      code: component.code,
      propsSchema: component.propsSchema as Record<string, unknown>,
      tags: component.tags,
      thumbnail: component.thumbnail || undefined,
      framework: component.framework,
      styleSystem: component.styleSystem,
      complexity: component.complexity,
      usage: component.usage,
      variants: component.variants || [],
      examples: component.examples || [],
      dependencies: component.dependencies || []
    };
  }
}

// Export singleton instance
export const componentLibraryService = new ComponentLibraryService();
