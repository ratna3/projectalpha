import { PrismaClient } from '@prisma/client';
import * as fs from 'fs/promises';
import * as path from 'path';

const prisma = new PrismaClient();

export interface SchemaValidationInput {
  schema: string;
  projectId?: string;
  name: string;
  description?: string;
  createdBy: string;
}

export interface ValidationError {
  line?: number;
  column?: number;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  metadata: {
    modelCount: number;
    relationCount: number;
    indexCount: number;
    enumCount: number;
  };
}

export interface SchemaAnalysis {
  models: ModelInfo[];
  enums: EnumInfo[];
  relations: RelationInfo[];
  indexes: IndexInfo[];
}

interface ModelInfo {
  name: string;
  fieldCount: number;
  hasId: boolean;
  hasTimestamps: boolean;
}

interface EnumInfo {
  name: string;
  values: string[];
}

interface RelationInfo {
  from: string;
  to: string;
  type: 'one-to-one' | 'one-to-many' | 'many-to-many';
  fields: string[];
}

interface IndexInfo {
  model: string;
  fields: string[];
  isUnique: boolean;
}

/**
 * Schema Validation Service
 * Validates Prisma schemas for syntax, compatibility, and best practices
 */
class SchemaValidationService {
  /**
   * Validate a Prisma schema
   */
  async validateSchema(input: SchemaValidationInput): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];
    
    try {
      // Basic syntax validation
      this.validateSyntax(input.schema, errors, warnings);
      
      // Structure validation
      this.validateStructure(input.schema, errors, warnings);
      
      // Best practices validation
      this.validateBestPractices(input.schema, warnings);
      
      // Analyze schema
      const analysis = this.analyzeSchema(input.schema);
      
      const metadata = {
        modelCount: analysis.models.length,
        relationCount: analysis.relations.length,
        indexCount: analysis.indexes.length,
        enumCount: analysis.enums.length,
      };
      
      // Save validated schema
      const validationErrors = errors.length > 0 ? JSON.stringify(errors) : null;
      
      await prisma.generatedSchema.create({
        data: {
          projectId: input.projectId,
          name: input.name,
          description: input.description,
          schema: input.schema,
          metadata,
          isValidated: errors.length === 0,
          validationErrors,
          createdBy: input.createdBy,
        },
      });
      
      // Audit log
      await this.logAudit('schema_validate', 'schema', null, input.createdBy, {
        schemaName: input.name,
        isValid: errors.length === 0,
        errorCount: errors.length,
        warningCount: warnings.length,
      }, errors.length === 0 ? 'success' : 'failed', 0);
      
      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        metadata,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      errors.push({
        message: `Validation failed: ${errorMessage}`,
        severity: 'error',
      });
      
      return {
        isValid: false,
        errors,
        warnings,
        metadata: {
          modelCount: 0,
          relationCount: 0,
          indexCount: 0,
          enumCount: 0,
        },
      };
    }
  }

  /**
   * Validate basic syntax
   */
  private validateSyntax(schema: string, errors: ValidationError[], warnings: ValidationError[]): void {
    // Check for required sections
    if (!schema.includes('datasource db')) {
      errors.push({
        message: 'Missing required datasource db block',
        severity: 'error',
      });
    }
    
    if (!schema.includes('generator client')) {
      errors.push({
        message: 'Missing required generator client block',
        severity: 'error',
      });
    }
    
    // Check for at least one model
    if (!schema.match(/model\s+\w+\s*{/)) {
      warnings.push({
        message: 'No models defined in schema',
        severity: 'warning',
      });
    }
    
    // Check for balanced braces
    const openBraces = (schema.match(/{/g) || []).length;
    const closeBraces = (schema.match(/}/g) || []).length;
    
    if (openBraces !== closeBraces) {
      errors.push({
        message: `Unbalanced braces: ${openBraces} opening, ${closeBraces} closing`,
        severity: 'error',
      });
    }
    
    // Check for valid field types
    const validTypes = [
      'String', 'Boolean', 'Int', 'BigInt', 'Float', 'Decimal', 
      'DateTime', 'Json', 'Bytes'
    ];
    
    const lines = schema.split('\n');
    lines.forEach((line, index) => {
      // Check for field definitions
      const fieldMatch = line.match(/^\s+(\w+)\s+(\w+)/);
      if (fieldMatch) {
        const fieldType = fieldMatch[2];
        // Check if it's a valid scalar type or a model reference
        if (!validTypes.includes(fieldType) && !schema.includes(`model ${fieldType}`)) {
          // Might be a model reference, which is okay
          // Only warn if it looks suspicious
          if (fieldType.length < 2 || fieldType === fieldType.toLowerCase()) {
            warnings.push({
              line: index + 1,
              message: `Potentially invalid field type: ${fieldType}`,
              severity: 'warning',
            });
          }
        }
      }
    });
  }

  /**
   * Validate schema structure
   */
  private validateStructure(schema: string, errors: ValidationError[], warnings: ValidationError[]): void {
    const models = this.extractModels(schema);
    
    models.forEach((model) => {
      // Check for ID field
      if (!model.fields.some(f => f.includes('@id') || f.includes('@unique'))) {
        errors.push({
          message: `Model ${model.name} must have at least one @id or @unique field`,
          severity: 'error',
        });
      }
      
      // Check for timestamps (best practice)
      const hasCreatedAt = model.fields.some(f => f.includes('createdAt'));
      const hasUpdatedAt = model.fields.some(f => f.includes('updatedAt'));
      
      if (!hasCreatedAt || !hasUpdatedAt) {
        warnings.push({
          message: `Model ${model.name} should have createdAt and updatedAt fields`,
          severity: 'warning',
        });
      }
      
      // Check for empty models
      if (model.fields.length === 0) {
        errors.push({
          message: `Model ${model.name} has no fields`,
          severity: 'error',
        });
      }
    });
    
    // Check for naming conventions
    const modelNames = models.map(m => m.name);
    modelNames.forEach((name) => {
      if (name !== this.pascalCase(name)) {
        warnings.push({
          message: `Model ${name} should use PascalCase`,
          severity: 'warning',
        });
      }
    });
  }

  /**
   * Validate best practices
   */
  private validateBestPractices(schema: string, warnings: ValidationError[]): void {
    // Check for @map directive usage
    if (!schema.includes('@@map')) {
      warnings.push({
        message: 'Consider using @@map to customize database table names',
        severity: 'info',
      });
    }
    
    // Check for indexes on relation fields
    const relationFields = schema.match(/@relation\([^)]+\)/g) || [];
    if (relationFields.length > 0) {
      const indexCount = (schema.match(/@@index/g) || []).length;
      if (indexCount === 0) {
        warnings.push({
          message: 'Consider adding indexes on foreign key fields for better performance',
          severity: 'info',
        });
      }
    }
    
    // Check for cascade deletes
    if (schema.includes('@relation') && !schema.includes('onDelete: Cascade')) {
      warnings.push({
        message: 'Consider defining onDelete behavior for relations',
        severity: 'info',
      });
    }
  }

  /**
   * Analyze schema structure
   */
  analyzeSchema(schema: string): SchemaAnalysis {
    const models = this.extractModels(schema);
    const enums = this.extractEnums(schema);
    const relations = this.extractRelations(schema);
    const indexes = this.extractIndexes(schema);
    
    const modelInfos: ModelInfo[] = models.map(model => ({
      name: model.name,
      fieldCount: model.fields.length,
      hasId: model.fields.some(f => f.includes('@id')),
      hasTimestamps: model.fields.some(f => f.includes('createdAt')) && 
                      model.fields.some(f => f.includes('updatedAt')),
    }));
    
    return {
      models: modelInfos,
      enums,
      relations,
      indexes,
    };
  }

  /**
   * Extract models from schema
   */
  private extractModels(schema: string): Array<{ name: string; fields: string[] }> {
    const models: Array<{ name: string; fields: string[] }> = [];
    const modelRegex = /model\s+(\w+)\s*{([^}]+)}/g;
    let match;
    
    while ((match = modelRegex.exec(schema)) !== null) {
      const name = match[1];
      const body = match[2];
      const fields = body.split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('//'));
      
      models.push({ name, fields });
    }
    
    return models;
  }

  /**
   * Extract enums from schema
   */
  private extractEnums(schema: string): EnumInfo[] {
    const enums: EnumInfo[] = [];
    const enumRegex = /enum\s+(\w+)\s*{([^}]+)}/g;
    let match;
    
    while ((match = enumRegex.exec(schema)) !== null) {
      const name = match[1];
      const body = match[2];
      const values = body.split('\n')
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('//'));
      
      enums.push({ name, values });
    }
    
    return enums;
  }

  /**
   * Extract relations from schema
   */
  private extractRelations(schema: string): RelationInfo[] {
    const relations: RelationInfo[] = [];
    const relationRegex = /(\w+)\s+(\w+)(\[\])?\s+@relation/g;
    let match;
    
    while ((match = relationRegex.exec(schema)) !== null) {
      const type = match[1];
      const relatedModel = match[2];
      const isArray = !!match[3];
      
      relations.push({
        from: 'Unknown', // Would need more context to determine
        to: relatedModel,
        type: isArray ? 'one-to-many' : 'one-to-one',
        fields: [type],
      });
    }
    
    return relations;
  }

  /**
   * Extract indexes from schema
   */
  private extractIndexes(schema: string): IndexInfo[] {
    const indexes: IndexInfo[] = [];
    const indexRegex = /@@(index|unique)\(\[([^\]]+)\]\)/g;
    let match;
    
    while ((match = indexRegex.exec(schema)) !== null) {
      const isUnique = match[1] === 'unique';
      const fields = match[2].split(',').map(f => f.trim());
      
      indexes.push({
        model: 'Unknown', // Would need more context
        fields,
        isUnique,
      });
    }
    
    return indexes;
  }

  /**
   * Convert string to PascalCase
   */
  private pascalCase(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Get schema by ID
   */
  async getSchema(id: string) {
    const schema = await prisma.generatedSchema.findUnique({
      where: { id },
    });
    
    if (!schema) {
      throw new Error('Schema not found');
    }
    
    return schema;
  }

  /**
   * List schemas
   */
  async listSchemas(projectId?: string) {
    const where = projectId ? { projectId } : {};
    
    const schemas = await prisma.generatedSchema.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    
    return schemas;
  }

  /**
   * Apply schema (generate migration)
   */
  async applySchema(id: string, userId?: string): Promise<void> {
    const schema = await this.getSchema(id);
    
    if (!schema.isValidated) {
      throw new Error('Cannot apply unvalidated schema');
    }
    
    // Write schema to file
    const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
    await fs.writeFile(schemaPath, schema.schema);
    
    // Update record
    await prisma.generatedSchema.update({
      where: { id },
      data: {
        isApplied: true,
        appliedAt: new Date(),
      },
    });
    
    await this.logAudit('schema_apply', 'schema', id, userId, {
      schemaName: schema.name,
    }, 'success', 0);
  }

  /**
   * Compare two schemas
   */
  async compareSchemas(schema1Id: string, schema2Id: string): Promise<any> {
    const [schema1, schema2] = await Promise.all([
      this.getSchema(schema1Id),
      this.getSchema(schema2Id),
    ]);
    
    const analysis1 = this.analyzeSchema(schema1.schema);
    const analysis2 = this.analyzeSchema(schema2.schema);
    
    return {
      schema1: {
        id: schema1.id,
        name: schema1.name,
        analysis: analysis1,
      },
      schema2: {
        id: schema2.id,
        name: schema2.name,
        analysis: analysis2,
      },
      differences: {
        modelsAdded: analysis2.models.length - analysis1.models.length,
        enumsAdded: analysis2.enums.length - analysis1.enums.length,
        relationsAdded: analysis2.relations.length - analysis1.relations.length,
        indexesAdded: analysis2.indexes.length - analysis1.indexes.length,
      },
    };
  }

  /**
   * Log audit trail
   */
  private async logAudit(
    action: string,
    entityType: string,
    entityId: string | null,
    userId: string | undefined,
    details: any,
    status: string,
    duration: number
  ): Promise<void> {
    try {
      await prisma.databaseAuditLog.create({
        data: {
          action,
          entityType,
          entityId,
          userId,
          details,
          status,
          duration,
        },
      });
    } catch (error) {
      console.error('Failed to create audit log:', error);
    }
  }
}

export const schemaValidationService = new SchemaValidationService();
