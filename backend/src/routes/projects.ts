import { Router } from 'express';
import { body, param } from 'express-validator';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import * as projectController from '../controllers/projectController';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', projectController.getProjects);

router.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('description').optional().trim(),
    validate,
  ],
  projectController.createProject
);

router.get('/:id', [param('id').isString(), validate], projectController.getProject);

router.put(
  '/:id',
  [
    param('id').isString(),
    body('name').optional().trim().notEmpty(),
    body('description').optional().trim(),
    body('status').optional().isIn(['draft', 'active', 'archived']),
    validate,
  ],
  projectController.updateProject
);

router.delete('/:id', [param('id').isString(), validate], projectController.deleteProject);

export default router;
