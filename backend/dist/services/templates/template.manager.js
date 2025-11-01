"use strict";
/**
 * Template Manager
 *
 * Manages loading, caching, and retrieving templates.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TemplateManager = void 0;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const template_types_1 = require("../../types/template.types");
const template_renderer_1 = require("./template.renderer");
/**
 * TemplateManager class
 *
 * Handles template loading, caching, and retrieval.
 */
class TemplateManager {
    constructor(templatesDir) {
        this.templates = new Map();
        this.templatesByCategory = new Map();
        this.renderer = new template_renderer_1.TemplateRenderer();
        this.templatesDir = templatesDir || path_1.default.join(__dirname, '../../templates');
    }
    /**
     * Initialize template manager by loading all templates
     */
    async initialize() {
        await this.loadAllTemplates();
    }
    /**
     * Load all templates from the templates directory
     */
    async loadAllTemplates() {
        const categories = Object.values(template_types_1.TemplateCategory);
        for (const category of categories) {
            const categoryDir = path_1.default.join(this.templatesDir, category);
            try {
                const files = await promises_1.default.readdir(categoryDir);
                const templateFiles = files.filter(f => f.endsWith('.hbs'));
                for (const file of templateFiles) {
                    try {
                        await this.loadTemplate(category, file);
                    }
                    catch (error) {
                        console.error(`Failed to load template ${file}:`, error);
                    }
                }
            }
            catch (error) {
                // Category directory might not exist yet
                console.warn(`Category directory not found: ${category}`);
            }
        }
    }
    /**
     * Load a single template file
     */
    async loadTemplate(category, filename) {
        const filePath = path_1.default.join(this.templatesDir, category, filename);
        const content = await promises_1.default.readFile(filePath, 'utf-8');
        // Extract metadata from template comments (if exists)
        const metadata = this.extractMetadata(content, category, filename);
        const template = {
            metadata,
            content: this.stripMetadata(content),
        };
        // Store template
        this.templates.set(metadata.id, template);
        // Store by category
        if (!this.templatesByCategory.has(category)) {
            this.templatesByCategory.set(category, []);
        }
        this.templatesByCategory.get(category)?.push(template);
    }
    /**
     * Extract metadata from template comments
     *
     * Metadata format in template:
     * {{!--
     * @name: Template Name
     * @description: Template description
     * @tags: tag1, tag2, tag3
     * @version: 1.0.0
     * @variables:
     *   - name: variableName
     *     type: string
     *     description: Variable description
     *     required: true
     * --}}
     */
    extractMetadata(content, category, filename) {
        const metadataMatch = content.match(/{{!--\s*([\s\S]*?)\s*--}}/);
        if (!metadataMatch) {
            // Generate basic metadata from filename
            const id = filename.replace('.hbs', '');
            return {
                id: `${category}-${id}`,
                name: id.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                description: `${category} template`,
                category,
                tags: [category],
                version: '1.0.0',
                variables: [],
            };
        }
        const metadataText = metadataMatch[1];
        const lines = metadataText.split('\n').map(l => l.trim());
        const metadata = {
            category,
            tags: [category],
            variables: [],
        };
        // Parse metadata lines
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (line.startsWith('@name:')) {
                metadata.name = line.replace('@name:', '').trim();
            }
            else if (line.startsWith('@description:')) {
                metadata.description = line.replace('@description:', '').trim();
            }
            else if (line.startsWith('@tags:')) {
                metadata.tags = line.replace('@tags:', '').split(',').map(t => t.trim());
            }
            else if (line.startsWith('@version:')) {
                metadata.version = line.replace('@version:', '').trim();
            }
            else if (line.startsWith('@author:')) {
                metadata.author = line.replace('@author:', '').trim();
            }
        }
        // Generate ID from filename
        metadata.id = `${category}-${filename.replace('.hbs', '')}`;
        return metadata;
    }
    /**
     * Strip metadata comments from template content
     */
    stripMetadata(content) {
        return content.replace(/{{!--\s*[\s\S]*?\s*--}}\n?/, '');
    }
    /**
     * Get template by ID
     */
    getTemplate(id) {
        return this.templates.get(id);
    }
    /**
     * Get templates by category
     */
    getTemplatesByCategory(category) {
        return this.templatesByCategory.get(category) || [];
    }
    /**
     * Get templates by tag
     */
    getTemplatesByTag(tag) {
        return Array.from(this.templates.values()).filter(t => t.metadata.tags.includes(tag));
    }
    /**
     * Search templates
     */
    searchTemplates(query) {
        const lowerQuery = query.toLowerCase();
        return Array.from(this.templates.values()).filter(t => {
            const searchableText = `${t.metadata.name} ${t.metadata.description} ${t.metadata.tags.join(' ')}`.toLowerCase();
            return searchableText.includes(lowerQuery);
        });
    }
    /**
     * List all templates with metadata
     */
    listTemplates() {
        const templates = Array.from(this.templates.values()).map(t => t.metadata);
        const categories = Object.values(template_types_1.TemplateCategory).reduce((acc, cat) => {
            acc[cat] = this.templatesByCategory.get(cat)?.length || 0;
            return acc;
        }, {});
        return {
            templates,
            total: templates.length,
            categories,
        };
    }
    /**
     * Get template renderer
     */
    getRenderer() {
        return this.renderer;
    }
    /**
     * Reload templates from disk
     */
    async reload() {
        this.templates.clear();
        this.templatesByCategory.clear();
        this.renderer.clearCache();
        await this.loadAllTemplates();
    }
    /**
     * Add template programmatically
     */
    addTemplate(template) {
        this.templates.set(template.metadata.id, template);
        const category = template.metadata.category;
        if (!this.templatesByCategory.has(category)) {
            this.templatesByCategory.set(category, []);
        }
        this.templatesByCategory.get(category)?.push(template);
    }
    /**
     * Remove template
     */
    removeTemplate(id) {
        const template = this.templates.get(id);
        if (!template)
            return false;
        this.templates.delete(id);
        const category = template.metadata.category;
        const categoryTemplates = this.templatesByCategory.get(category);
        if (categoryTemplates) {
            const index = categoryTemplates.findIndex(t => t.metadata.id === id);
            if (index !== -1) {
                categoryTemplates.splice(index, 1);
            }
        }
        this.renderer.clearCache(id);
        return true;
    }
    /**
     * Check if template exists
     */
    hasTemplate(id) {
        return this.templates.has(id);
    }
    /**
     * Get total number of templates
     */
    getTemplateCount() {
        return this.templates.size;
    }
}
exports.TemplateManager = TemplateManager;
//# sourceMappingURL=template.manager.js.map