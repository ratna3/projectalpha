/**
 * Template Manager
 * 
 * Manages loading, caching, and retrieving templates.
 */

import fs from 'fs/promises';
import path from 'path';
import {
  Template,
  TemplateMetadata,
  TemplateCategory,
  TemplateListResponse,
} from '../../types/template.types';
import { TemplateRenderer } from './template.renderer';

/**
 * TemplateManager class
 * 
 * Handles template loading, caching, and retrieval.
 */
export class TemplateManager {
  private templates: Map<string, Template>;
  private templatesByCategory: Map<TemplateCategory, Template[]>;
  private renderer: TemplateRenderer;
  private templatesDir: string;

  constructor(templatesDir?: string) {
    this.templates = new Map();
    this.templatesByCategory = new Map();
    this.renderer = new TemplateRenderer();
    this.templatesDir = templatesDir || path.join(__dirname, '../../templates');
  }

  /**
   * Initialize template manager by loading all templates
   */
  async initialize(): Promise<void> {
    await this.loadAllTemplates();
  }

  /**
   * Load all templates from the templates directory
   */
  private async loadAllTemplates(): Promise<void> {
    const categories = Object.values(TemplateCategory);

    for (const category of categories) {
      const categoryDir = path.join(this.templatesDir, category);
      
      try {
        const files = await fs.readdir(categoryDir);
        const templateFiles = files.filter(f => f.endsWith('.hbs'));

        for (const file of templateFiles) {
          try {
            await this.loadTemplate(category, file);
          } catch (error) {
            console.error(`Failed to load template ${file}:`, error);
          }
        }
      } catch (error) {
        // Category directory might not exist yet
        console.warn(`Category directory not found: ${category}`);
      }
    }
  }

  /**
   * Load a single template file
   */
  private async loadTemplate(category: TemplateCategory, filename: string): Promise<void> {
    const filePath = path.join(this.templatesDir, category, filename);
    const content = await fs.readFile(filePath, 'utf-8');

    // Extract metadata from template comments (if exists)
    const metadata = this.extractMetadata(content, category, filename);
    
    const template: Template = {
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
  private extractMetadata(content: string, category: TemplateCategory, filename: string): TemplateMetadata {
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

    const metadata: Partial<TemplateMetadata> = {
      category,
      tags: [category],
      variables: [],
    };

    // Parse metadata lines
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      if (line.startsWith('@name:')) {
        metadata.name = line.replace('@name:', '').trim();
      } else if (line.startsWith('@description:')) {
        metadata.description = line.replace('@description:', '').trim();
      } else if (line.startsWith('@tags:')) {
        metadata.tags = line.replace('@tags:', '').split(',').map(t => t.trim());
      } else if (line.startsWith('@version:')) {
        metadata.version = line.replace('@version:', '').trim();
      } else if (line.startsWith('@author:')) {
        metadata.author = line.replace('@author:', '').trim();
      }
    }

    // Generate ID from filename
    metadata.id = `${category}-${filename.replace('.hbs', '')}`;

    return metadata as TemplateMetadata;
  }

  /**
   * Strip metadata comments from template content
   */
  private stripMetadata(content: string): string {
    return content.replace(/{{!--\s*[\s\S]*?\s*--}}\n?/, '');
  }

  /**
   * Get template by ID
   */
  getTemplate(id: string): Template | undefined {
    return this.templates.get(id);
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(category: TemplateCategory): Template[] {
    return this.templatesByCategory.get(category) || [];
  }

  /**
   * Get templates by tag
   */
  getTemplatesByTag(tag: string): Template[] {
    return Array.from(this.templates.values()).filter(t =>
      t.metadata.tags.includes(tag)
    );
  }

  /**
   * Search templates
   */
  searchTemplates(query: string): Template[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.templates.values()).filter(t => {
      const searchableText = `${t.metadata.name} ${t.metadata.description} ${t.metadata.tags.join(' ')}`.toLowerCase();
      return searchableText.includes(lowerQuery);
    });
  }

  /**
   * List all templates with metadata
   */
  listTemplates(): TemplateListResponse {
    const templates = Array.from(this.templates.values()).map(t => t.metadata);
    
    const categories = Object.values(TemplateCategory).reduce((acc, cat) => {
      acc[cat] = this.templatesByCategory.get(cat)?.length || 0;
      return acc;
    }, {} as Record<TemplateCategory, number>);

    return {
      templates,
      total: templates.length,
      categories,
    };
  }

  /**
   * Get template renderer
   */
  getRenderer(): TemplateRenderer {
    return this.renderer;
  }

  /**
   * Reload templates from disk
   */
  async reload(): Promise<void> {
    this.templates.clear();
    this.templatesByCategory.clear();
    this.renderer.clearCache();
    await this.loadAllTemplates();
  }

  /**
   * Add template programmatically
   */
  addTemplate(template: Template): void {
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
  removeTemplate(id: string): boolean {
    const template = this.templates.get(id);
    if (!template) return false;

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
  hasTemplate(id: string): boolean {
    return this.templates.has(id);
  }

  /**
   * Get total number of templates
   */
  getTemplateCount(): number {
    return this.templates.size;
  }
}
