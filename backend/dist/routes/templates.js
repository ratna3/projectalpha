"use strict";
/**
 * Template Routes
 *
 * API routes for template operations.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const templateController = __importStar(require("../controllers/templateController"));
const router = (0, express_1.Router)();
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
exports.default = router;
//# sourceMappingURL=templates.js.map