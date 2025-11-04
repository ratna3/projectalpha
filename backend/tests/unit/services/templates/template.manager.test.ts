import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TemplateManager } from '@/services/templates/template.manager';
import type { Template, RenderContext } from '@/types/template.types';

describe('TemplateManager', () => {
  let templateManager: TemplateManager;

  beforeEach(() => {
    templateManager = new TemplateManager();
    vi.clearAllMocks();
  });

  describe('getTemplate', () => {
    it('should load a template by name', async () => {
      const template = await templateManager.getTemplate('react-component');

      expect(template).toBeDefined();
      expect(template.name).toBe('react-component');
      expect(template.content).toBeTruthy();
    });

    it('should throw error for non-existent template', async () => {
      await expect(
        templateManager.getTemplate('non-existent-template')
      ).rejects.toThrow();
    });

    it('should cache loaded templates', async () => {
      const template1 = await templateManager.getTemplate('react-component');
      const template2 = await templateManager.getTemplate('react-component');

      expect(template1).toBe(template2);
    });

    it('should load template with variables', async () => {
      const template = await templateManager.getTemplate('express-controller');

      expect(template.variables).toBeDefined();
      expect(Array.isArray(template.variables)).toBe(true);
      expect(template.variables.length).toBeGreaterThan(0);
    });
  });

  describe('renderTemplate', () => {
    it('should render template with context', async () => {
      const context: RenderContext = {
        name: 'UserController',
        methods: ['create', 'read', 'update', 'delete'],
        includeValidation: true,
      };

      const result = await templateManager.renderTemplate(
        'express-controller',
        context
      );

      expect(result.content).toContain('UserController');
      expect(result.content).toContain('create');
      expect(result.content).toContain('read');
    });

    it('should handle missing variables with defaults', async () => {
      const context: RenderContext = {
        name: 'TestComponent',
      };

      const result = await templateManager.renderTemplate(
        'react-component',
        context
      );

      expect(result.content).toBeTruthy();
      expect(result.content).toContain('TestComponent');
    });

    it('should render multiple files from template', async () => {
      const context: RenderContext = {
        name: 'UserModule',
        includeTests: true,
        includeStyles: true,
      };

      const result = await templateManager.renderTemplate('full-module', context);

      expect(result.files).toBeDefined();
      expect(result.files.length).toBeGreaterThan(1);
      expect(result.files.some((f) => f.path.includes('test'))).toBe(true);
      expect(result.files.some((f) => f.path.includes('style'))).toBe(true);
    });

    it('should escape HTML in rendered content', async () => {
      const context: RenderContext = {
        name: '<script>alert("xss")</script>',
      };

      const result = await templateManager.renderTemplate(
        'react-component',
        context
      );

      expect(result.content).not.toContain('<script>');
    });

    it('should handle handlebars helpers', async () => {
      const context: RenderContext = {
        items: ['one', 'two', 'three'],
      };

      const result = await templateManager.renderTemplate('list-component', context);

      expect(result.content).toContain('one');
      expect(result.content).toContain('two');
      expect(result.content).toContain('three');
    });
  });

  describe('listTemplates', () => {
    it('should list all available templates', async () => {
      const templates = await templateManager.listTemplates();

      expect(Array.isArray(templates)).toBe(true);
      expect(templates.length).toBeGreaterThan(0);
    });

    it('should filter templates by category', async () => {
      const componentTemplates = await templateManager.listTemplates({
        category: 'components',
      });

      expect(componentTemplates.every((t) => t.category === 'components')).toBe(
        true
      );
    });

    it('should filter templates by language', async () => {
      const tsTemplates = await templateManager.listTemplates({
        language: 'typescript',
      });

      expect(tsTemplates.every((t) => t.language === 'typescript')).toBe(true);
    });

    it('should return template metadata', async () => {
      const templates = await templateManager.listTemplates();

      templates.forEach((template) => {
        expect(template).toHaveProperty('id');
        expect(template).toHaveProperty('name');
        expect(template).toHaveProperty('description');
        expect(template).toHaveProperty('category');
      });
    });
  });

  describe('validateTemplate', () => {
    it('should validate correct template syntax', async () => {
      const validTemplate: Template = {
        id: 'test-1',
        name: 'test-template',
        content: 'export const {{name}} = () => <div>{{content}}</div>;',
        variables: ['name', 'content'],
        category: 'components',
      };

      const result = await templateManager.validateTemplate(validTemplate);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect invalid handlebars syntax', async () => {
      const invalidTemplate: Template = {
        id: 'test-2',
        name: 'invalid-template',
        content: 'export const {{name} = () => <div>;', // Missing closing brace
        variables: ['name'],
        category: 'components',
      };

      const result = await templateManager.validateTemplate(invalidTemplate);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should detect undefined variables', async () => {
      const template: Template = {
        id: 'test-3',
        name: 'test-template',
        content: 'export const {{name}} = () => <div>{{undefinedVar}}</div>;',
        variables: ['name'], // undefinedVar not in variables list
        category: 'components',
      };

      const result = await templateManager.validateTemplate(template);

      expect(result.warnings).toBeDefined();
      expect(result.warnings?.some((w) => w.includes('undefinedVar'))).toBe(true);
    });

    it('should validate required variables', async () => {
      const template: Template = {
        id: 'test-4',
        name: 'test-template',
        content: 'export const Component = () => <div />;',
        variables: ['requiredName'],
        required: ['requiredName'],
        category: 'components',
      };

      const result = await templateManager.validateTemplate(template);

      expect(result.valid).toBe(true);
    });
  });

  describe('createTemplate', () => {
    it('should create a new template', async () => {
      const newTemplate: Template = {
        id: 'custom-1',
        name: 'custom-template',
        content: 'export const {{name}} = {{code}};',
        variables: ['name', 'code'],
        category: 'custom',
      };

      const result = await templateManager.createTemplate(newTemplate);

      expect(result).toBeDefined();
      expect(result.id).toBe('custom-1');
    });

    it('should prevent duplicate template names', async () => {
      const template: Template = {
        id: 'dup-1',
        name: 'react-component', // Already exists
        content: 'test',
        variables: [],
        category: 'components',
      };

      await expect(templateManager.createTemplate(template)).rejects.toThrow(
        /already exists/i
      );
    });

    it('should validate template before creating', async () => {
      const invalidTemplate: Template = {
        id: 'invalid-1',
        name: 'invalid',
        content: '{{unclosed', // Invalid handlebars
        variables: [],
        category: 'custom',
      };

      await expect(
        templateManager.createTemplate(invalidTemplate)
      ).rejects.toThrow();
    });
  });

  describe('updateTemplate', () => {
    it('should update existing template', async () => {
      const updates: Partial<Template> = {
        content: 'export const {{name}} = () => <div>Updated</div>;',
        description: 'Updated description',
      };

      const result = await templateManager.updateTemplate(
        'react-component',
        updates
      );

      expect(result.content).toBe(updates.content);
      expect(result.description).toBe(updates.description);
    });

    it('should throw error for non-existent template', async () => {
      await expect(
        templateManager.updateTemplate('non-existent', { content: 'test' })
      ).rejects.toThrow();
    });

    it('should invalidate cache after update', async () => {
      const original = await templateManager.getTemplate('react-component');

      await templateManager.updateTemplate('react-component', {
        content: 'new content',
      });

      const updated = await templateManager.getTemplate('react-component');

      expect(updated.content).not.toBe(original.content);
    });
  });

  describe('deleteTemplate', () => {
    it('should delete template', async () => {
      await templateManager.deleteTemplate('custom-template');

      await expect(templateManager.getTemplate('custom-template')).rejects.toThrow();
    });

    it('should not allow deleting system templates', async () => {
      await expect(
        templateManager.deleteTemplate('react-component')
      ).rejects.toThrow(/system template/i);
    });

    it('should remove from cache after deletion', async () => {
      await templateManager.getTemplate('custom-template'); // Load into cache
      await templateManager.deleteTemplate('custom-template');

      await expect(templateManager.getTemplate('custom-template')).rejects.toThrow();
    });
  });

  describe('performance', () => {
    it('should render template in under 100ms', async () => {
      const startTime = Date.now();

      await templateManager.renderTemplate('react-component', {
        name: 'TestComponent',
      });

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(100);
    });

    it('should handle concurrent renders', async () => {
      const renders = Array.from({ length: 10 }, (_, i) =>
        templateManager.renderTemplate('react-component', {
          name: `Component${i}`,
        })
      );

      const results = await Promise.all(renders);

      expect(results).toHaveLength(10);
      results.forEach((result, i) => {
        expect(result.content).toContain(`Component${i}`);
      });
    });

    it('should cache compiled templates', async () => {
      // First render compiles
      const start1 = Date.now();
      await templateManager.renderTemplate('react-component', { name: 'Test1' });
      const duration1 = Date.now() - start1;

      // Second render uses cache
      const start2 = Date.now();
      await templateManager.renderTemplate('react-component', { name: 'Test2' });
      const duration2 = Date.now() - start2;

      expect(duration2).toBeLessThan(duration1);
    });
  });
});
