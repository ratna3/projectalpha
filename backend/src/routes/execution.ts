import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as controller from '../controllers/executionController';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Execute code directly (synchronous)
router.post('/execute', controller.executeCode);

// Queue execution (asynchronous)
router.post('/queue', controller.queueExecution);

// Get execution status
router.get('/executions/:id', controller.getExecutionStatus);

// Get user's executions
router.get('/executions', controller.getUserExecutions);

// Cancel execution
router.post('/executions/:id/cancel', controller.cancelExecution);

// Get queue statistics
router.get('/stats/queue', controller.getQueueStats);

// Get running executions
router.get('/stats/running', controller.getRunningExecutions);

// Check Docker availability
router.get('/docker/check', controller.checkDocker);

// Get Docker system info
router.get('/docker/info', controller.getDockerInfo);

// Stop all executions (admin only - should add admin middleware)
router.post('/admin/stop-all', controller.stopAllExecutions);

export default router;
