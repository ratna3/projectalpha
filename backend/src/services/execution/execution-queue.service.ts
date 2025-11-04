import { codeExecutionService, ExecutionOptions, ExecutionResult } from './code-execution.service';
import { AppError } from '../../middleware/errorHandler';

export interface QueuedExecution {
  id: string;
  userId: string;
  projectId?: string;
  options: ExecutionOptions;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  result?: ExecutionResult;
  error?: string;
  queuedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

class ExecutionQueueService {
  private queue: Map<string, QueuedExecution> = new Map();
  private running: Set<string> = new Set();
  private readonly MAX_CONCURRENT = 5; // Max concurrent executions
  private readonly MAX_QUEUE_SIZE = 50; // Max queued executions

  /**
   * Add execution to queue
   */
  async queueExecution(
    executionId: string,
    userId: string,
    options: ExecutionOptions,
    projectId?: string
  ): Promise<QueuedExecution> {
    // Check queue size
    if (this.queue.size >= this.MAX_QUEUE_SIZE) {
      throw new AppError('Execution queue is full. Please try again later.', 503);
    }

    const execution: QueuedExecution = {
      id: executionId,
      userId,
      projectId,
      options,
      status: 'queued',
      queuedAt: new Date(),
    };

    this.queue.set(executionId, execution);

    // Try to process immediately if capacity available
    this.processQueue();

    return execution;
  }

  /**
   * Process queued executions
   */
  private async processQueue(): Promise<void> {
    // Check if we can run more
    if (this.running.size >= this.MAX_CONCURRENT) {
      return;
    }

    // Find next queued execution
    const nextExecution = Array.from(this.queue.values()).find(
      (exec) => exec.status === 'queued'
    );

    if (!nextExecution) {
      return;
    }

    // Mark as running
    nextExecution.status = 'running';
    nextExecution.startedAt = new Date();
    this.running.add(nextExecution.id);

    // Execute
    try {
      const result = await codeExecutionService.executeCode(nextExecution.options);

      nextExecution.status = result.success ? 'completed' : 'failed';
      nextExecution.result = result;
      nextExecution.completedAt = new Date();
    } catch (error: any) {
      nextExecution.status = 'failed';
      nextExecution.error = error.message || 'Execution failed';
      nextExecution.completedAt = new Date();
    } finally {
      this.running.delete(nextExecution.id);

      // Try to process next in queue
      this.processQueue();
    }
  }

  /**
   * Get execution status
   */
  getExecution(executionId: string): QueuedExecution | undefined {
    return this.queue.get(executionId);
  }

  /**
   * Get all executions for a user
   */
  getUserExecutions(userId: string): QueuedExecution[] {
    return Array.from(this.queue.values()).filter((exec) => exec.userId === userId);
  }

  /**
   * Cancel an execution
   */
  async cancelExecution(executionId: string, userId: string): Promise<void> {
    const execution = this.queue.get(executionId);

    if (!execution) {
      throw new AppError('Execution not found', 404);
    }

    if (execution.userId !== userId) {
      throw new AppError('Unauthorized', 403);
    }

    if (execution.status === 'completed' || execution.status === 'failed') {
      throw new AppError('Execution already finished', 400);
    }

    if (execution.status === 'running') {
      // Try to stop the Docker container
      try {
        await codeExecutionService.stopExecution(executionId);
      } catch (error) {
        // Container might already be stopped
      }
    }

    execution.status = 'cancelled';
    execution.completedAt = new Date();
    this.running.delete(executionId);
  }

  /**
   * Clean up old executions
   */
  cleanupOldExecutions(maxAge: number = 3600000): void {
    // Default: 1 hour
    const now = Date.now();

    Array.from(this.queue.entries()).forEach(([id, execution]) => {
      const age = now - execution.queuedAt.getTime();

      if (
        age > maxAge &&
        (execution.status === 'completed' ||
          execution.status === 'failed' ||
          execution.status === 'cancelled')
      ) {
        this.queue.delete(id);
      }
    });
  }

  /**
   * Get queue statistics
   */
  getStats(): {
    total: number;
    queued: number;
    running: number;
    completed: number;
    failed: number;
    cancelled: number;
  } {
    const executions = Array.from(this.queue.values());

    return {
      total: executions.length,
      queued: executions.filter((e) => e.status === 'queued').length,
      running: executions.filter((e) => e.status === 'running').length,
      completed: executions.filter((e) => e.status === 'completed').length,
      failed: executions.filter((e) => e.status === 'failed').length,
      cancelled: executions.filter((e) => e.status === 'cancelled').length,
    };
  }

  /**
   * Clear all executions
   */
  clear(): void {
    this.queue.clear();
    this.running.clear();
  }
}

export const executionQueueService = new ExecutionQueueService();

// Auto cleanup every 10 minutes
setInterval(() => {
  executionQueueService.cleanupOldExecutions();
}, 600000);
