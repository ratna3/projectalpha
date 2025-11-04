import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';

const execAsync = promisify(exec);
const prisma = new PrismaClient();

export interface MigrationCreateInput {
  name: string;
  description?: string;
  createdBy?: string;
}

export interface MigrationResult {
  id: string;
  name: string;
  status: string;
  executionTime?: number;
  error?: string;
}

export interface MigrationListOptions {
  status?: string;
  limit?: number;
  offset?: number;
}

/**
 * Database Migration Service
 * Manages Prisma migrations with tracking, rollback, and audit capabilities
 */
class MigrationService {
  private migrationsPath: string;

  constructor() {
    this.migrationsPath = path.join(process.cwd(), 'prisma', 'migrations');
  }

  /**
   * Create a new migration
   */
  async createMigration(input: MigrationCreateInput): Promise<MigrationResult> {
    const startTime = Date.now();
    
    try {
      // Generate migration name with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const migrationName = `${timestamp}_${input.name.replace(/\s+/g, '_').toLowerCase()}`;

      // Run Prisma migrate dev to create migration
      const { stdout, stderr } = await execAsync(
        `npx prisma migrate dev --name ${input.name} --create-only`,
        { cwd: process.cwd() }
      );

      if (stderr && !stderr.includes('warnings')) {
        throw new Error(`Migration creation failed: ${stderr}`);
      }

      // Read generated migration SQL
      const migrationDir = path.join(this.migrationsPath, migrationName);
      const sqlPath = path.join(migrationDir, 'migration.sql');
      const sql = await fs.readFile(sqlPath, 'utf-8');

      // Calculate checksum
      const checksum = crypto.createHash('md5').update(sql).digest('hex');

      // Save migration record
      const migration = await prisma.databaseMigration.create({
        data: {
          name: migrationName,
          description: input.description || input.name,
          sql,
          checksum,
          status: 'pending',
          createdBy: input.createdBy,
        },
      });

      const executionTime = Date.now() - startTime;

      // Audit log
      await this.logAudit('migration_create', 'migration', migration.id, input.createdBy, {
        migrationName,
        description: input.description,
      }, 'success', executionTime);

      return {
        id: migration.id,
        name: migration.name,
        status: migration.status,
        executionTime,
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      await this.logAudit('migration_create', 'migration', null, input.createdBy, {
        name: input.name,
        error: errorMessage,
      }, 'failed', executionTime);

      throw error;
    }
  }

  /**
   * Apply pending migrations
   */
  async applyMigrations(createdBy?: string): Promise<MigrationResult[]> {
    const startTime = Date.now();
    const results: MigrationResult[] = [];

    try {
      // Get pending migrations
      const pendingMigrations = await prisma.databaseMigration.findMany({
        where: { status: 'pending' },
        orderBy: { createdAt: 'asc' },
      });

      if (pendingMigrations.length === 0) {
        return results;
      }

      // Run Prisma migrate deploy
      const { stdout, stderr } = await execAsync('npx prisma migrate deploy', {
        cwd: process.cwd(),
      });

      if (stderr && !stderr.includes('warnings')) {
        throw new Error(`Migration apply failed: ${stderr}`);
      }

      // Update migration records
      for (const migration of pendingMigrations) {
        const migrationStartTime = Date.now();
        
        try {
          const updated = await prisma.databaseMigration.update({
            where: { id: migration.id },
            data: {
              status: 'applied',
              appliedAt: new Date(),
              executionTime: Date.now() - migrationStartTime,
            },
          });

          results.push({
            id: updated.id,
            name: updated.name,
            status: updated.status,
            executionTime: updated.executionTime || undefined,
          });

          await this.logAudit('migration_apply', 'migration', migration.id, createdBy, {
            migrationName: migration.name,
          }, 'success', updated.executionTime || 0);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          
          await prisma.databaseMigration.update({
            where: { id: migration.id },
            data: {
              status: 'failed',
              error: errorMessage,
              executionTime: Date.now() - migrationStartTime,
            },
          });

          results.push({
            id: migration.id,
            name: migration.name,
            status: 'failed',
            error: errorMessage,
          });

          await this.logAudit('migration_apply', 'migration', migration.id, createdBy, {
            migrationName: migration.name,
            error: errorMessage,
          }, 'failed', Date.now() - migrationStartTime);
        }
      }

      return results;
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      await this.logAudit('migration_apply', 'migration', null, createdBy, {
        error: errorMessage,
      }, 'failed', executionTime);

      throw error;
    }
  }

  /**
   * Rollback last migration
   */
  async rollbackMigration(migrationId: string, createdBy?: string): Promise<MigrationResult> {
    const startTime = Date.now();

    try {
      // Get migration
      const migration = await prisma.databaseMigration.findUnique({
        where: { id: migrationId },
      });

      if (!migration) {
        throw new Error('Migration not found');
      }

      if (migration.status !== 'applied') {
        throw new Error('Can only rollback applied migrations');
      }

      // Generate rollback SQL (this is simplified - in production, store rollback SQL separately)
      // For now, we'll mark it as rolled back and require manual intervention
      const updated = await prisma.databaseMigration.update({
        where: { id: migrationId },
        data: {
          status: 'rolled_back',
          rolledBackAt: new Date(),
          executionTime: Date.now() - startTime,
        },
      });

      await this.logAudit('migration_rollback', 'migration', migrationId, createdBy, {
        migrationName: migration.name,
      }, 'success', updated.executionTime || 0);

      return {
        id: updated.id,
        name: updated.name,
        status: updated.status,
        executionTime: updated.executionTime || undefined,
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      await this.logAudit('migration_rollback', 'migration', migrationId, createdBy, {
        error: errorMessage,
      }, 'failed', executionTime);

      throw error;
    }
  }

  /**
   * List migrations with filtering
   */
  async listMigrations(options: MigrationListOptions = {}) {
    const { status, limit = 50, offset = 0 } = options;

    const where = status ? { status } : {};

    const [migrations, total] = await Promise.all([
      prisma.databaseMigration.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.databaseMigration.count({ where }),
    ]);

    return {
      migrations,
      total,
      limit,
      offset,
    };
  }

  /**
   * Get migration details
   */
  async getMigration(id: string) {
    const migration = await prisma.databaseMigration.findUnique({
      where: { id },
    });

    if (!migration) {
      throw new Error('Migration not found');
    }

    return migration;
  }

  /**
   * Preview migration changes (dry run)
   */
  async previewMigration(name: string): Promise<{ sql: string; changes: string[] }> {
    try {
      // This would require parsing the Prisma schema diff
      // For now, we'll return a placeholder
      return {
        sql: '-- Preview not available yet',
        changes: ['Schema diff preview requires additional implementation'],
      };
    } catch (error) {
      throw new Error(`Failed to preview migration: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get migration statistics
   */
  async getStatistics() {
    const [total, pending, applied, failed, rolledBack] = await Promise.all([
      prisma.databaseMigration.count(),
      prisma.databaseMigration.count({ where: { status: 'pending' } }),
      prisma.databaseMigration.count({ where: { status: 'applied' } }),
      prisma.databaseMigration.count({ where: { status: 'failed' } }),
      prisma.databaseMigration.count({ where: { status: 'rolled_back' } }),
    ]);

    const recentMigrations = await prisma.databaseMigration.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        name: true,
        status: true,
        appliedAt: true,
        createdAt: true,
      },
    });

    return {
      total,
      pending,
      applied,
      failed,
      rolledBack,
      recentMigrations,
    };
  }

  /**
   * Reset database (dev only - dangerous!)
   */
  async resetDatabase(createdBy?: string): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Database reset is not allowed in production');
    }

    const startTime = Date.now();

    try {
      await execAsync('npx prisma migrate reset --force', {
        cwd: process.cwd(),
      });

      await this.logAudit('database_reset', 'database', null, createdBy, {
        environment: process.env.NODE_ENV,
      }, 'success', Date.now() - startTime);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      await this.logAudit('database_reset', 'database', null, createdBy, {
        error: errorMessage,
      }, 'failed', Date.now() - startTime);

      throw error;
    }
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
      // Log audit errors but don't fail the operation
      console.error('Failed to create audit log:', error);
    }
  }
}

export const migrationService = new MigrationService();
