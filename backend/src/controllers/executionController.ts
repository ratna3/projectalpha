import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { codeExecutionService, executionQueueService } from '../services/execution';
import { AppError } from '../middleware/errorHandler';
import { randomUUID } from 'crypto';

/**
 * Execute code directly (synchronous)
 */
export const executeCode = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { code, language, timeout, memoryLimit, cpuLimit, dependencies } = req.body;

    if (!code || !language) {
      throw new AppError('Code and language are required', 400);
    }

    const result = await codeExecutionService.executeCode({
      code,
      language,
      timeout,
      memoryLimit,
      cpuLimit,
      dependencies,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Queue code execution (asynchronous)
 */
export const queueExecution = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { code, language, timeout, memoryLimit, cpuLimit, dependencies, projectId } = req.body;

    if (!code || !language) {
      throw new AppError('Code and language are required', 400);
    }

    const executionId = randomUUID();

    const execution = await executionQueueService.queueExecution(
      executionId,
      req.user!.id,
      {
        code,
        language,
        timeout,
        memoryLimit,
        cpuLimit,
        dependencies,
      },
      projectId
    );

    res.status(202).json({
      success: true,
      message: 'Execution queued',
      data: execution,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get execution status
 */
export const getExecutionStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const execution = executionQueueService.getExecution(id);

    if (!execution) {
      throw new AppError('Execution not found', 404);
    }

    if (execution.userId !== req.user!.id) {
      throw new AppError('Unauthorized', 403);
    }

    res.json({
      success: true,
      data: execution,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all user executions
 */
export const getUserExecutions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const executions = executionQueueService.getUserExecutions(req.user!.id);

    res.json({
      success: true,
      data: executions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Cancel execution
 */
export const cancelExecution = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    await executionQueueService.cancelExecution(id, req.user!.id);

    res.json({
      success: true,
      message: 'Execution cancelled',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get queue statistics
 */
export const getQueueStats = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stats = executionQueueService.getStats();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get running executions
 */
export const getRunningExecutions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const executions = await codeExecutionService.getRunningExecutions();

    res.json({
      success: true,
      data: executions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Check Docker availability
 */
export const checkDocker = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const isAvailable = await codeExecutionService.checkDockerAvailability();

    res.json({
      success: true,
      data: {
        available: isAvailable,
        message: isAvailable ? 'Docker is available' : 'Docker is not available',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Docker system info
 */
export const getDockerInfo = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const info = await codeExecutionService.getSystemInfo();

    res.json({
      success: true,
      data: info,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Stop all executions (admin only)
 */
export const stopAllExecutions = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    await codeExecutionService.cleanupAll();
    executionQueueService.clear();

    res.json({
      success: true,
      message: 'All executions stopped',
    });
  } catch (error) {
    next(error);
  }
};
