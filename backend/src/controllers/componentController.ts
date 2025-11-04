import { Request, Response, NextFunction } from 'express';
import { componentLibraryService } from '../services/components/component-library.service';
import { componentGeneratorService } from '../services/components/component-generator.service';
import { componentPreviewService } from '../services/components/component-preview.service';
import { componentCustomizationService } from '../services/components/component-customization.service';
import { componentDocumentationService } from '../services/components/component-documentation.service';

/**
 * Component Controller
 * Handles component library operations
 */
export class ComponentController {
  /**
   * List components
   * GET /api/components
   */
  async listComponents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        category,
        framework,
        styleSystem,
        complexity,
        tags,
        search,
        isPublic,
        isDefault,
        limit = '50',
        offset = '0'
      } = req.query;

      const result = await componentLibraryService.listComponents(
        {
          category: category as string,
          framework: framework as string,
          styleSystem: styleSystem as string,
          complexity: complexity as string,
          tags: tags ? (tags as string).split(',') : undefined,
          search: search as string,
          isPublic: isPublic === 'true',
          isDefault: isDefault === 'true'
        },
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get component by ID
   * GET /api/components/:id
   */
  async getComponent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const component = await componentLibraryService.getComponent(id);

      if (!component) {
        res.status(404).json({
          success: false,
          error: 'Component not found'
        });
        return;
      }

      res.json({
        success: true,
        data: component
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create component
   * POST /api/components
   */
  async createComponent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = (req as any).user?.id;

      const componentId = await componentLibraryService.createComponent({
        ...req.body,
        createdBy: userId
      });

      res.status(201).json({
        success: true,
        data: { componentId }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update component
   * PUT /api/components/:id
   */
  async updateComponent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      await componentLibraryService.updateComponent(id, req.body);

      res.json({
        success: true,
        message: 'Component updated successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete component
   * DELETE /api/components/:id
   */
  async deleteComponent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      await componentLibraryService.deleteComponent(id);

      res.json({
        success: true,
        message: 'Component deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get categories
   * GET /api/components/categories
   */
  async getCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await componentLibraryService.getCategories();

      res.json({
        success: true,
        data: categories
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search components
   * GET /api/components/search
   */
  async searchComponents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { q, limit = '20' } = req.query;

      if (!q) {
        res.status(400).json({
          success: false,
          error: 'Query parameter required'
        });
        return;
      }

      const components = await componentLibraryService.searchComponents(
        q as string,
        parseInt(limit as string)
      );

      res.json({
        success: true,
        data: components
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get popular components
   * GET /api/components/popular
   */
  async getPopular(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { limit = '10' } = req.query;

      const components = await componentLibraryService.getPopularComponents(
        parseInt(limit as string)
      );

      res.json({
        success: true,
        data: components
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get statistics
   * GET /api/components/statistics
   */
  async getStatistics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await componentLibraryService.getStatistics();

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Generate component
   * POST /api/components/generate
   */
  async generateComponent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = (req as any).user?.id;

      const generated = await componentGeneratorService.generateComponent(req.body);

      // Optionally save to database
      if (req.body.save) {
        const componentId = await componentGeneratorService.saveComponent(generated, userId);
        res.json({
          success: true,
          data: { ...generated, componentId }
        });
      } else {
        res.json({
          success: true,
          data: generated
        });
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Generate variant
   * POST /api/components/:id/variants/generate
   */
  async generateVariant(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { variantDescription } = req.body;

      const component = await componentLibraryService.getComponent(id);
      if (!component) {
        res.status(404).json({
          success: false,
          error: 'Component not found'
        });
        return;
      }

      const variant = await componentGeneratorService.generateVariant(
        component.code,
        variantDescription
      );

      res.json({
        success: true,
        data: variant
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Generate preview
   * POST /api/components/:id/preview
   */
  async generatePreview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const preview = await componentPreviewService.generatePreview({
        componentId: id,
        ...req.body
      });

      res.json({
        success: true,
        data: preview
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Customize component
   * POST /api/components/:id/customize
   */
  async customizeComponent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const customized = await componentCustomizationService.customizeComponent(id, req.body);

      res.json({
        success: true,
        data: customized
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Save to user library
   * POST /api/components/:id/save
   */
  async saveToUserLibrary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.id;
      const { customization, customName, projectId } = req.body;

      const userComponentId = await componentCustomizationService.saveToUserLibrary(
        userId,
        id,
        customization,
        customName,
        projectId
      );

      res.status(201).json({
        success: true,
        data: { userComponentId }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user components
   * GET /api/components/user/library
   */
  async getUserComponents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { projectId } = req.query;

      const components = await componentCustomizationService.getUserComponents(
        userId,
        projectId as string
      );

      res.json({
        success: true,
        data: components
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get customization options
   * GET /api/components/:id/customization-options
   */
  async getCustomizationOptions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const options = await componentCustomizationService.getCustomizationOptions(id);

      res.json({
        success: true,
        data: options
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get documentation
   * GET /api/components/:id/docs
   */
  async getDocumentation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { format = 'json' } = req.query;

      if (format === 'markdown') {
        const markdown = await componentDocumentationService.generateMarkdown(id);
        res.setHeader('Content-Type', 'text/markdown');
        res.send(markdown);
      } else {
        const docs = await componentDocumentationService.generateDocumentation(id);
        res.json({
          success: true,
          data: docs
        });
      }
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const componentController = new ComponentController();
