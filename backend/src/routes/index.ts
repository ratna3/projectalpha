import { Router } from 'express';
import authRoutes from './auth';
import projectRoutes from './projects';
import healthRoutes from './health';

const router = Router();

router.use('/auth', authRoutes);
router.use('/projects', projectRoutes);
router.use('/health', healthRoutes);

export default router;
