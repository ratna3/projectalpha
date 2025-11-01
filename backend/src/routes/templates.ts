/**
 * Template Routes
 * 
 * API routes for template operations.
 */

import { Router } from 'express';
import * as templateController from '../controllers/templateController';

const router = Router();

/**
 * @route   GET /api/templates
 * @desc    List all available templates
 * @access  Public
 */
router.get('/', templateController.listTemplates);

/**
 * @route   GET /api/templates/stats
 * @desc    Get template statistics
 * @access  Public
 */
router.get('/stats', templateController.getTemplateStats);

/**
 * @route   GET /api/templates/search
 * @desc    Search templates
 * @query   q - Search query
 * @access  Public
 */
router.get('/search', templateController.searchTemplates);

/**
 * @route   GET /api/templates/category/:category
 * @desc    Get templates by category
 * @param   category - Template category (component, api, database, config, project)
 * @access  Public
 */
router.get('/category/:category', templateController.getTemplatesByCategory);

/**
 * @route   GET /api/templates/:id
 * @desc    Get template by ID
 * @param   id - Template ID
 * @access  Public
 */
router.get('/:id', templateController.getTemplate);

/**
 * @route   POST /api/templates/:id/render
 * @desc    Render a template with context
 * @param   id - Template ID
 * @body    { context: object, validate?: boolean }
 * @access  Public
 */
router.post('/:id/render', templateController.renderTemplate);

/**
 * @route   POST /api/templates/:id/validate
 * @desc    Validate template context
 * @param   id - Template ID
 * @body    { context: object }
 * @access  Public
 */
router.post('/:id/validate', templateController.validateTemplateContext);

/**
 * @route   POST /api/templates/reload
 * @desc    Reload all templates from disk
 * @access  Public (should be protected in production)
 */
router.post('/reload', templateController.reloadTemplates);

export default router;
