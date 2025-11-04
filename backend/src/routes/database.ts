import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as databaseController from '../controllers/databaseController';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ==================== MIGRATIONS ====================

// Create a new migration
router.post('/migrations', databaseController.createMigration);

// Apply pending migrations
router.post('/migrations/apply', databaseController.applyMigrations);

// Rollback a migration
router.post('/migrations/:id/rollback', databaseController.rollbackMigration);

// List all migrations
router.get('/migrations', databaseController.listMigrations);

// Get migration details
router.get('/migrations/:id', databaseController.getMigration);

// Get migration statistics
router.get('/migrations/stats', databaseController.getMigrationStatistics);

// Reset database (dev only)
router.post('/migrations/reset', databaseController.resetDatabase);

// ==================== SEEDING ====================

// Create seed data
router.post('/seeds', databaseController.createSeedData);

// Run seeds
router.post('/seeds/run', databaseController.runSeeds);

// List all seeds
router.get('/seeds', databaseController.listSeeds);

// Get seed details
router.get('/seeds/:id', databaseController.getSeed);

// Delete seed
router.delete('/seeds/:id', databaseController.deleteSeed);

// Get seed statistics
router.get('/seeds/stats', databaseController.getSeedStatistics);

// Create default seeds
router.post('/seeds/defaults', databaseController.createDefaultSeeds);

// ==================== BACKUPS ====================

// Create backup
router.post('/backups', databaseController.createBackup);

// Restore backup
router.post('/backups/:id/restore', databaseController.restoreBackup);

// List all backups
router.get('/backups', databaseController.listBackups);

// Get backup details
router.get('/backups/:id', databaseController.getBackup);

// Delete backup
router.delete('/backups/:id', databaseController.deleteBackup);

// Get backup statistics
router.get('/backups/stats', databaseController.getBackupStatistics);

// ==================== SCHEMA VALIDATION ====================

// Validate schema
router.post('/schemas/validate', databaseController.validateSchema);

// Analyze schema
router.post('/schemas/analyze', databaseController.analyzeSchema);

// List schemas
router.get('/schemas', databaseController.listSchemas);

// Get schema details
router.get('/schemas/:id', databaseController.getSchema);

// Apply schema
router.post('/schemas/:id/apply', databaseController.applySchema);

// Compare schemas
router.post('/schemas/compare', databaseController.compareSchemas);

export default router;
