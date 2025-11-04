import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';

export interface CreateTemplateInput {
  name: string;
  description?: string;
  category: 'starter' | 'component' | 'api' | 'full-stack';
  thumbnail?: string;
  tags: string[];
  files: TemplateFile[];
  metadata?: {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    scripts?: Record<string, string>;
    [key: string]: any;
  };
  isPublic?: boolean;
}

export interface TemplateFile {
  path: string;
  content: string;
  language: string;
  description?: string;
}

export interface ApplyTemplateInput {
  templateId: string;
  projectId: string;
  variables?: Record<string, string>; // For template variable substitution
}

class ProjectTemplateService {
  /**
   * Create a new project template
   */
  async createTemplate(input: CreateTemplateInput, userId?: string) {
    const template = await prisma.projectTemplate.create({
      data: {
        name: input.name,
        description: input.description,
        category: input.category,
        thumbnail: input.thumbnail,
        tags: input.tags,
        files: JSON.stringify(input.files),
        metadata: input.metadata || {},
        isPublic: input.isPublic ?? true,
        createdBy: userId,
      },
    });

    return {
      ...template,
      files: JSON.parse(template.files),
    };
  }

  /**
   * Get all templates
   */
  async getTemplates(filters?: {
    category?: string;
    tags?: string[];
    isPublic?: boolean;
    search?: string;
  }) {
    const where: any = {};

    if (filters?.category) {
      where.category = filters.category;
    }

    if (filters?.isPublic !== undefined) {
      where.isPublic = filters.isPublic;
    }

    if (filters?.tags && filters.tags.length > 0) {
      where.tags = {
        hasSome: filters.tags,
      };
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const templates = await prisma.projectTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return templates.map((template: any) => ({
      ...template,
      files: JSON.parse(template.files),
    }));
  }

  /**
   * Get a specific template
   */
  async getTemplate(templateId: string) {
    const template = await prisma.projectTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new AppError('Template not found', 404);
    }

    return {
      ...template,
      files: JSON.parse(template.files),
    };
  }

  /**
   * Apply a template to a project
   */
  async applyTemplate(input: ApplyTemplateInput, userId: string) {
    // Get the template
    const template = await this.getTemplate(input.templateId);

    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: input.projectId, userId },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    const files = template.files as TemplateFile[];

    // Apply variable substitution if provided
    const processedFiles = files.map((file) => {
      let content = file.content;

      if (input.variables) {
        Object.entries(input.variables).forEach(([key, value]) => {
          const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
          content = content.replace(regex, value);
        });
      }

      return {
        ...file,
        content,
      };
    });

    // Create files in the project
    const createdFiles = await prisma.$transaction(
      processedFiles.map((file) =>
        prisma.file.upsert({
          where: {
            projectId_path: {
              projectId: input.projectId,
              path: file.path,
            },
          },
          create: {
            projectId: input.projectId,
            name: file.path.split('/').pop() || file.path,
            path: file.path,
            content: file.content,
            language: file.language,
          },
          update: {
            content: file.content,
            language: file.language,
          },
        })
      )
    );

    return {
      success: true,
      message: 'Template applied successfully',
      filesCreated: createdFiles.length,
      files: createdFiles,
      metadata: template.metadata,
    };
  }

  /**
   * Update a template
   */
  async updateTemplate(
    templateId: string,
    input: Partial<CreateTemplateInput>,
    userId?: string
  ) {
    const template = await prisma.projectTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new AppError('Template not found', 404);
    }

    // Check ownership if user is provided
    if (userId && template.createdBy && template.createdBy !== userId) {
      throw new AppError('Unauthorized to update this template', 403);
    }

    const updated = await prisma.projectTemplate.update({
      where: { id: templateId },
      data: {
        ...(input.name && { name: input.name }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.category && { category: input.category }),
        ...(input.thumbnail !== undefined && { thumbnail: input.thumbnail }),
        ...(input.tags && { tags: input.tags }),
        ...(input.files && { files: JSON.stringify(input.files) }),
        ...(input.metadata && { metadata: input.metadata }),
        ...(input.isPublic !== undefined && { isPublic: input.isPublic }),
      },
    });

    return {
      ...updated,
      files: JSON.parse(updated.files),
    };
  }

  /**
   * Delete a template
   */
  async deleteTemplate(templateId: string, userId?: string) {
    const template = await prisma.projectTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new AppError('Template not found', 404);
    }

    // Check ownership if user is provided
    if (userId && template.createdBy && template.createdBy !== userId) {
      throw new AppError('Unauthorized to delete this template', 403);
    }

    await prisma.projectTemplate.delete({
      where: { id: templateId },
    });

    return {
      success: true,
      message: 'Template deleted successfully',
    };
  }

  /**
   * Get template categories
   */
  async getCategories() {
    const templates = await prisma.projectTemplate.findMany({
      select: { category: true },
    });

    const categories = [...new Set(templates.map((t: any) => t.category))];
    return categories;
  }

  /**
   * Get all unique tags
   */
  async getTags() {
    const templates = await prisma.projectTemplate.findMany({
      select: { tags: true },
    });

    const allTags = templates.flatMap((t: any) => t.tags);
    const uniqueTags = [...new Set(allTags)];
    return uniqueTags.sort();
  }

  /**
   * Create a template from an existing project
   */
  async createFromProject(
    projectId: string,
    templateData: Omit<CreateTemplateInput, 'files'>,
    userId: string
  ) {
    // Verify project ownership
    const project = await prisma.project.findFirst({
      where: { id: projectId, userId },
      include: {
        files: true,
      },
    });

    if (!project) {
      throw new AppError('Project not found', 404);
    }

    // Convert project files to template format
    const templateFiles: TemplateFile[] = project.files.map((file: any) => ({
      path: file.path,
      content: file.content,
      language: file.language,
    }));

    return this.createTemplate(
      {
        ...templateData,
        files: templateFiles,
      },
      userId
    );
  }
}

export const projectTemplateService = new ProjectTemplateService();
