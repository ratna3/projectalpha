import { Router } from 'express';
import authRoutes from './auth';
import projectRoutes from './projects';
import healthRoutes from './health';
import aiRoutes from './ai';
import templateRoutes from './templates';
import chatRoutes from './chat';
import projectManagementRoutes from './projectManagement';
import executionRoutes from './execution';
import databaseRoutes from './database';
import cacheRoutes from './cache';
import generationRoutes from './generation';
import componentRoutes from './components';
import deploymentRoutes from './deployments';
import collaborationRoutes from './collaboration';

const router = Router();

router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/project-management', projectManagementRoutes);
router.use('/execution', executionRoutes);
router.use('/database', databaseRoutes);
router.use('/cache', cacheRoutes);
router.use('/generation', generationRoutes);
router.use('/components', componentRoutes);
router.use('/deployments', deploymentRoutes);
router.use('/collaboration', collaborationRoutes);
router.use('/ai', aiRoutes);
router.use('/templates', templateRoutes);
router.use('/chat', chatRoutes);
router.use('/health', healthRoutes);

export default router;
