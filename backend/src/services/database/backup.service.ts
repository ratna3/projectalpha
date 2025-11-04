import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import * as zlib from 'zlib';

const execAsync = promisify(exec);
const gzipAsync = promisify(zlib.gzip);
const gunzipAsync = promisify(zlib.gunzip);
const prisma = new PrismaClient();

export interface BackupCreateInput {
  name: string;
  description?: string;
  format?: 'sql' | 'dump' | 'custom';
  compressed?: boolean;
  createdBy?: string;
}

export interface BackupRestoreOptions {
  backupId: string;
  userId?: string;
}

export interface BackupListOptions {
  status?: string;
  limit?: number;
  offset?: number;
}

export interface BackupResult {
  id: string;
  name: string;
  filePath: string;
  fileSize: number;
  status: string;
  duration: number;
  error?: string;
}

/**
 * Database Backup Service
 * Manages automated database backups and restore operations
 */
class BackupService {
  private backupDir: string;

  constructor() {
    this.backupDir = path.join(process.cwd(), 'backups');
  }

  /**
   * Create database backup
   */
  async createBackup(input: BackupCreateInput): Promise<BackupResult> {
    const startTime = Date.now();
    
    try {
      // Ensure backup directory exists
      await fs.mkdir(this.backupDir, { recursive: true });
      
      // Generate backup filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const filename = `${input.name}_${timestamp}.${input.format || 'sql'}${input.compressed !== false ? '.gz' : ''}`;
      const filePath = path.join(this.backupDir, filename);
      
      // Get database URL
      const databaseUrl = process.env.DATABASE_URL;
      if (!databaseUrl) {
        throw new Error('DATABASE_URL not configured');
      }
      
      // Parse database connection
      const dbUrl = new URL(databaseUrl);
      const dbName = dbUrl.pathname.slice(1);
      const dbUser = dbUrl.username;
      const dbPassword = dbUrl.password;
      const dbHost = dbUrl.hostname;
      const dbPort = dbUrl.port || '5432';
      
      // Create temporary SQL file
      const tempSqlFile = path.join(this.backupDir, `temp_${timestamp}.sql`);
      
      // Set PGPASSWORD environment variable
      const env = { ...process.env, PGPASSWORD: dbPassword };
      
      // Run pg_dump
      const dumpCommand = `pg_dump -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} -F p -f ${tempSqlFile}`;
      
      await execAsync(dumpCommand, { env });
      
      // Read SQL file
      let sqlContent = await fs.readFile(tempSqlFile, 'utf-8');
      
      // Compress if requested
      if (input.compressed !== false) {
        const compressed = await gzipAsync(Buffer.from(sqlContent));
        await fs.writeFile(filePath, compressed);
      } else {
        await fs.writeFile(filePath, sqlContent);
      }
      
      // Delete temporary file
      await fs.unlink(tempSqlFile);
      
      // Get file stats
      const stats = await fs.stat(filePath);
      const fileSize = stats.size;
      
      // Calculate checksum
      const fileContent = await fs.readFile(filePath);
      const checksum = crypto.createHash('sha256').update(fileContent).digest('hex');
      
      // Get database metadata
      const metadata = await this.getDatabaseMetadata();
      
      // Save backup record
      const backup = await prisma.databaseBackup.create({
        data: {
          name: input.name,
          description: input.description,
          filePath,
          fileSize,
          format: input.format || 'sql',
          compressed: input.compressed !== false,
          checksum,
          status: 'completed',
          metadata,
          createdBy: input.createdBy,
          completedAt: new Date(),
        },
      });
      
      const duration = Date.now() - startTime;
      
      // Audit log
      await this.logAudit('backup_create', 'backup', backup.id, input.createdBy, {
        backupName: input.name,
        fileSize,
        format: input.format,
      }, 'success', duration);
      
      return {
        id: backup.id,
        name: backup.name,
        filePath: backup.filePath,
        fileSize: backup.fileSize,
        status: backup.status,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Save failed backup record
      try {
        await prisma.databaseBackup.create({
          data: {
            name: input.name,
            description: input.description,
            filePath: '',
            fileSize: BigInt(0),
            format: input.format || 'sql',
            compressed: input.compressed !== false,
            checksum: '',
            status: 'failed',
            error: errorMessage,
            createdBy: input.createdBy,
          },
        });
      } catch (dbError) {
        console.error('Failed to save backup record:', dbError);
      }
      
      await this.logAudit('backup_create', 'backup', null, input.createdBy, {
        backupName: input.name,
        error: errorMessage,
      }, 'failed', duration);
      
      throw error;
    }
  }

  /**
   * Restore database from backup
   */
  async restoreBackup(options: BackupRestoreOptions): Promise<BackupResult> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Database restore is restricted in production. Use manual procedures.');
    }
    
    const startTime = Date.now();
    
    try {
      // Get backup record
      const backup = await prisma.databaseBackup.findUnique({
        where: { id: options.backupId },
      });
      
      if (!backup) {
        throw new Error('Backup not found');
      }
      
      if (backup.status !== 'completed') {
        throw new Error('Can only restore completed backups');
      }
      
      // Verify backup file exists
      try {
        await fs.access(backup.filePath);
      } catch {
        throw new Error('Backup file not found');
      }
      
      // Verify checksum
      const fileContent = await fs.readFile(backup.filePath);
      const currentChecksum = crypto.createHash('sha256').update(fileContent).digest('hex');
      
      if (currentChecksum !== backup.checksum) {
        throw new Error('Backup file integrity check failed');
      }
      
      // Read and decompress if needed
      let sqlContent: string;
      
      if (backup.compressed) {
        const decompressed = await gunzipAsync(fileContent);
        sqlContent = decompressed.toString('utf-8');
      } else {
        sqlContent = fileContent.toString('utf-8');
      }
      
      // Get database connection info
      const databaseUrl = process.env.DATABASE_URL;
      if (!databaseUrl) {
        throw new Error('DATABASE_URL not configured');
      }
      
      const dbUrl = new URL(databaseUrl);
      const dbName = dbUrl.pathname.slice(1);
      const dbUser = dbUrl.username;
      const dbPassword = dbUrl.password;
      const dbHost = dbUrl.hostname;
      const dbPort = dbUrl.port || '5432';
      
      // Create temporary SQL file
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const tempSqlFile = path.join(this.backupDir, `restore_${timestamp}.sql`);
      await fs.writeFile(tempSqlFile, sqlContent);
      
      // Set PGPASSWORD environment variable
      const env = { ...process.env, PGPASSWORD: dbPassword };
      
      // Drop and recreate database (WARNING: Destructive!)
      // In production, this should be done manually
      const dropCommand = `psql -h ${dbHost} -p ${dbPort} -U ${dbUser} -c "DROP DATABASE IF EXISTS ${dbName};"`;
      const createCommand = `psql -h ${dbHost} -p ${dbPort} -U ${dbUser} -c "CREATE DATABASE ${dbName};"`;
      
      await execAsync(dropCommand, { env });
      await execAsync(createCommand, { env });
      
      // Restore from backup
      const restoreCommand = `psql -h ${dbHost} -p ${dbPort} -U ${dbUser} -d ${dbName} -f ${tempSqlFile}`;
      await execAsync(restoreCommand, { env });
      
      // Delete temporary file
      await fs.unlink(tempSqlFile);
      
      // Update backup record
      const updated = await prisma.databaseBackup.update({
        where: { id: options.backupId },
        data: {
          status: 'restored',
          restoredAt: new Date(),
        },
      });
      
      const duration = Date.now() - startTime;
      
      await this.logAudit('backup_restore', 'backup', backup.id, options.userId, {
        backupName: backup.name,
      }, 'success', duration);
      
      return {
        id: updated.id,
        name: updated.name,
        filePath: updated.filePath,
        fileSize: Number(updated.fileSize),
        status: updated.status,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      await this.logAudit('backup_restore', 'backup', options.backupId, options.userId, {
        error: errorMessage,
      }, 'failed', duration);
      
      throw error;
    }
  }

  /**
   * List backups
   */
  async listBackups(options: BackupListOptions = {}) {
    const { status, limit = 50, offset = 0 } = options;
    
    const where = status ? { status } : {};
    
    const [backups, total] = await Promise.all([
      prisma.databaseBackup.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        select: {
          id: true,
          name: true,
          description: true,
          fileSize: true,
          format: true,
          compressed: true,
          status: true,
          createdAt: true,
          completedAt: true,
          restoredAt: true,
          metadata: true,
        },
      }),
      prisma.databaseBackup.count({ where }),
    ]);
    
    return {
      backups: backups.map(b => ({ ...b, fileSize: Number(b.fileSize) })),
      total,
      limit,
      offset,
    };
  }

  /**
   * Get backup details
   */
  async getBackup(id: string) {
    const backup = await prisma.databaseBackup.findUnique({
      where: { id },
    });
    
    if (!backup) {
      throw new Error('Backup not found');
    }
    
    return { ...backup, fileSize: Number(backup.fileSize) };
  }

  /**
   * Delete backup
   */
  async deleteBackup(id: string, userId?: string): Promise<void> {
    const backup = await prisma.databaseBackup.findUnique({
      where: { id },
    });
    
    if (!backup) {
      throw new Error('Backup not found');
    }
    
    // Delete file if exists
    try {
      await fs.unlink(backup.filePath);
    } catch (error) {
      console.warn(`Failed to delete backup file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    // Update backup status
    await prisma.databaseBackup.update({
      where: { id },
      data: { status: 'deleted' },
    });
    
    await this.logAudit('backup_delete', 'backup', id, userId, {
      backupName: backup.name,
    }, 'success', 0);
  }

  /**
   * Get database metadata
   */
  private async getDatabaseMetadata(): Promise<any> {
    try {
      // Get table counts
      const tables = await prisma.$queryRaw`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
      ` as any[];
      
      const tableCounts: Record<string, number> = {};
      
      for (const table of tables) {
        const tableName = table.table_name;
        const result = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM "${tableName}"`) as any[];
        tableCounts[tableName] = parseInt(result[0].count, 10);
      }
      
      // Get database size
      const sizeResult = await prisma.$queryRaw`
        SELECT pg_database_size(current_database()) as size
      ` as any[];
      
      const databaseSize = sizeResult[0].size;
      
      return {
        tableCount: tables.length,
        tableCounts,
        databaseSize: Number(databaseSize),
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Failed to get database metadata:', error);
      return {};
    }
  }

  /**
   * Get backup statistics
   */
  async getStatistics() {
    const [total, completed, failed, deleted] = await Promise.all([
      prisma.databaseBackup.count(),
      prisma.databaseBackup.count({ where: { status: 'completed' } }),
      prisma.databaseBackup.count({ where: { status: 'failed' } }),
      prisma.databaseBackup.count({ where: { status: 'deleted' } }),
    ]);
    
    // Calculate total backup size
    const backups = await prisma.databaseBackup.findMany({
      where: { status: 'completed' },
      select: { fileSize: true },
    });
    
    const totalSize = backups.reduce((sum, b) => sum + Number(b.fileSize), 0);
    
    const recentBackups = await prisma.databaseBackup.findMany({
      where: { status: 'completed' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        name: true,
        fileSize: true,
        createdAt: true,
        completedAt: true,
      },
    });
    
    return {
      total,
      completed,
      failed,
      deleted,
      totalSize,
      recentBackups: recentBackups.map(b => ({ ...b, fileSize: Number(b.fileSize) })),
    };
  }

  /**
   * Schedule automatic backups (would need a cron job in production)
   */
  async scheduleBackup(
    name: string,
    schedule: string, // cron expression
    userId?: string
  ): Promise<any> {
    // This is a placeholder - actual implementation would use node-cron or similar
    return {
      message: 'Backup scheduling requires cron job implementation',
      schedule,
      name,
      userId,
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

export const backupService = new BackupService();
