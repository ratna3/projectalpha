/**
 * Template Controller
 *
 * Handles HTTP requests for template operations.
 */
import { Request, Response } from 'express';
/**
 * List all available templates
 */
export declare const listTemplates: (_req: Request, res: Response) => Promise<void>;
/**
 * Get template by ID
 */
export declare const getTemplate: (req: Request, res: Response) => Promise<void>;
/**
 * Get templates by category
 */
export declare const getTemplatesByCategory: (req: Request, res: Response) => Promise<void>;
/**
 * Search templates
 */
export declare const searchTemplates: (req: Request, res: Response) => Promise<void>;
/**
 * Render a template
 */
export declare const renderTemplate: (req: Request, res: Response) => Promise<void>;
/**
 * Validate template context
 */
export declare const validateTemplateContext: (req: Request, res: Response) => Promise<void>;
/**
 * Get template statistics
 */
export declare const getTemplateStats: (_req: Request, res: Response) => Promise<void>;
/**
 * Reload templates from disk
 */
export declare const reloadTemplates: (_req: Request, res: Response) => Promise<void>;
//# sourceMappingURL=templateController.d.ts.map