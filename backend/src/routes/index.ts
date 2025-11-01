import { Router } from 'express';
import authRoutes from './auth';
import projectRoutes from './projects';
import healthRoutes from './health';
import aiRoutes from './ai';

const router = Router();

router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/ai', aiRoutes);
router.use('/health', healthRoutes);

export default router;
