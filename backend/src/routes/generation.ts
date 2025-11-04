import { Router } from 'express';
import { generationController } from '../controllers/generationController';
import { authenticate } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Workflow management
router.post('/workflows', generationController.startWorkflow.bind(generationController));
router.get(
  '/workflows/:workflowId',
  generationController.getWorkflowStatus.bind(generationController)
);
router.post(
  '/workflows/:workflowId/execute',
  generationController.executeStep.bind(generationController)
);
router.post(
  '/workflows/:workflowId/advance',
  generationController.advanceStep.bind(generationController)
);
router.post(
  '/workflows/:workflowId/back',
  generationController.goBackStep.bind(generationController)
);
router.post(
  '/workflows/:workflowId/skip',
  generationController.skipStep.bind(generationController)
);
router.post(
  '/workflows/:workflowId/cancel',
  generationController.cancelWorkflow.bind(generationController)
);

// Requirements
router.post(
  '/workflows/:workflowId/requirements',
  generationController.submitRequirements.bind(generationController)
);
router.post('/questions', generationController.getQuestions.bind(generationController));

// Confirmations
router.post(
  '/confirmations/:confirmationId',
  generationController.handleConfirmation.bind(generationController)
);
router.get(
  '/workflows/:workflowId/confirmations',
  generationController.getPendingConfirmations.bind(generationController)
);

// Refinement
router.post(
  '/workflows/:workflowId/refine',
  generationController.refineCode.bind(generationController)
);
router.get(
  '/workflows/:workflowId/refinements',
  generationController.getRefinementHistory.bind(generationController)
);

// Snapshots and rollback
router.post(
  '/workflows/:workflowId/snapshots',
  generationController.createSnapshot.bind(generationController)
);
router.get(
  '/workflows/:workflowId/snapshots',
  generationController.getSnapshots.bind(generationController)
);
router.post(
  '/workflows/:workflowId/rollback',
  generationController.rollback.bind(generationController)
);

// Templates
router.get('/templates', generationController.getFlowTemplates.bind(generationController));

export default router;
