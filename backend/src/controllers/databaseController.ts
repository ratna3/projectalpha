import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  migrationService,
  seedService,
  backupService,
  schemaValidationService,
} from '../services/database';

/**
 * Database Management Controller
 * Handles database operations: migrations, seeding, backups, schema validation
 */

// ==================== MIGRATIONS ====================

export const createMigration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, description } = req.body;
    const userId = req.user?.id;

    const result = await migrationService.createMigration({
      name,
      description,
      createdBy: userId,
    });

    res.status(201).json({
      success: true,
      message: 'Migration created successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const applyMigrations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;

    const results = await migrationService.applyMigrations(userId);

    res.json({
      success: true,
      message: `Applied ${results.length} migration(s)`,
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

export const rollbackMigration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const result = await migrationService.rollbackMigration(id, userId);

    res.json({
      success: true,
      message: 'Migration rolled back successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const listMigrations = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, limit, offset } = req.query;

    const result = await migrationService.listMigrations({
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getMigration = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const migration = await migrationService.getMigration(id);

    res.json({
      success: true,
      data: migration,
    });
  } catch (error) {
    next(error);
  }
};

export const getMigrationStatistics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = await migrationService.getStatistics();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

export const resetDatabase = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        error: 'Database reset is not allowed in production',
      });
    }

    const userId = req.user?.id;

    await migrationService.resetDatabase(userId);

    res.json({
      success: true,
      message: 'Database reset successfully',
    });
  } catch (error) {
    next(error);
  }
};

// ==================== SEEDING ====================

export const createSeedData = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, description, category, data, dependencies, order } = req.body;
    const userId = req.user?.id;

    const seed = await seedService.createSeedData({
      name,
      description,
      category,
      data,
      dependencies,
      order,
      createdBy: userId,
    });

    res.status(201).json({
      success: true,
      message: 'Seed data created successfully',
      data: seed,
    });
  } catch (error) {
    next(error);
  }
};

export const runSeeds = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { seeds, categories, force } = req.body;
    const userId = req.user?.id;

    const results = await seedService.runSeeds(
      { seeds, categories, force },
      userId
    );

    res.json({
      success: true,
      message: `Executed ${results.length} seed(s)`,
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

export const listSeeds = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { category } = req.query;

    const seeds = await seedService.listSeeds(category as string);

    res.json({
      success: true,
      data: seeds,
    });
  } catch (error) {
    next(error);
  }
};

export const getSeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const seed = await seedService.getSeed(id);

    res.json({
      success: true,
      data: seed,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteSeed = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    await seedService.deleteSeed(id, userId);

    res.json({
      success: true,
      message: 'Seed deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getSeedStatistics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = await seedService.getStatistics();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

export const createDefaultSeeds = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;

    const count = await seedService.createDefaultSeeds(userId);

    res.json({
      success: true,
      message: `Created ${count} default seed(s)`,
      data: { count },
    });
  } catch (error) {
    next(error);
  }
};

// ==================== BACKUPS ====================

export const createBackup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, description, format, compressed } = req.body;
    const userId = req.user?.id;

    const result = await backupService.createBackup({
      name,
      description,
      format,
      compressed,
      createdBy: userId,
    });

    res.status(201).json({
      success: true,
      message: 'Backup created successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const restoreBackup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        error: 'Database restore is restricted in production',
      });
    }

    const result = await backupService.restoreBackup({
      backupId: id,
      userId,
    });

    res.json({
      success: true,
      message: 'Backup restored successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const listBackups = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { status, limit, offset } = req.query;

    const result = await backupService.listBackups({
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getBackup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const backup = await backupService.getBackup(id);

    res.json({
      success: true,
      data: backup,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteBackup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    await backupService.deleteBackup(id, userId);

    res.json({
      success: true,
      message: 'Backup deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getBackupStatistics = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = await backupService.getStatistics();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

// ==================== SCHEMA VALIDATION ====================

export const validateSchema = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { schema, projectId, name, description } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'User not authenticated',
      });
    }

    const result = await schemaValidationService.validateSchema({
      schema,
      projectId,
      name,
      description,
      createdBy: userId,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const analyzeSchema = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { schema } = req.body;

    const analysis = schemaValidationService.analyzeSchema(schema);

    res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    next(error);
  }
};

export const listSchemas = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { projectId } = req.query;

    const schemas = await schemaValidationService.listSchemas(projectId as string);

    res.json({
      success: true,
      data: schemas,
    });
  } catch (error) {
    next(error);
  }
};

export const getSchema = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const schema = await schemaValidationService.getSchema(id);

    res.json({
      success: true,
      data: schema,
    });
  } catch (error) {
    next(error);
  }
};

export const applySchema = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    await schemaValidationService.applySchema(id, userId);

    res.json({
      success: true,
      message: 'Schema applied successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const compareSchemas = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { schema1Id, schema2Id } = req.body;

    const comparison = await schemaValidationService.compareSchemas(schema1Id, schema2Id);

    res.json({
      success: true,
      data: comparison,
    });
  } catch (error) {
    next(error);
  }
};
