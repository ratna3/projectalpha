import { prisma } from '../../config/database';
import crypto from 'crypto';

export interface WorkflowSnapshot {
  stepNumber: number;
  state: Record<string, unknown>;
  files: Array<{ path: string; content: string }>;
  checksum: string;
}

/**
 * Rollback Service
 * Manages workflow snapshots and enables rollback to previous states
 */
export class RollbackService {
  /**
   * Create snapshot of current workflow state
   */
  async createSnapshot(
    workflowId: string,
    stepNumber: number,
    state: Record<string, unknown>,
    files: Array<{ path: string; content: string }>,
    name?: string
  ): Promise<string> {
    // Generate checksum
    const stateStr = JSON.stringify({ state, files });
    const checksum = crypto.createHash('sha256').update(stateStr).digest('hex');

    const snapshot = await prisma.workflowSnapshot.create({
      data: {
        workflowId,
        stepNumber,
        name: name || `Step ${stepNumber} Snapshot`,
        description: `Automatic snapshot at step ${stepNumber}`,
        state: state as object,
        files: files as object,
        checksum
      }
    });

    return snapshot.id;
  }

  /**
   * Get snapshots for workflow
   */
  async getSnapshots(workflowId: string): Promise<WorkflowSnapshot[]> {
    const snapshots = await prisma.workflowSnapshot.findMany({
      where: { workflowId },
      orderBy: { stepNumber: 'desc' }
    });

    return snapshots.map(snapshot => ({
      stepNumber: snapshot.stepNumber,
      state: snapshot.state as Record<string, unknown>,
      files: snapshot.files as Array<{ path: string; content: string }>,
      checksum: snapshot.checksum
    }));
  }

  /**
   * Rollback to specific snapshot
   */
  async rollbackToSnapshot(
    workflowId: string,
    snapshotId: string
  ): Promise<WorkflowSnapshot> {
    const snapshot = await prisma.workflowSnapshot.findUnique({
      where: { id: snapshotId }
    });

    if (!snapshot || snapshot.workflowId !== workflowId) {
      throw new Error('Snapshot not found');
    }

    if (!snapshot.canRollback) {
      throw new Error('This snapshot cannot be rolled back');
    }

    // Update workflow to snapshot state
    await prisma.generationWorkflow.update({
      where: { id: workflowId },
      data: {
        currentStep: snapshot.stepNumber,
        context: snapshot.state as object
      }
    });

    // Reset steps after snapshot
    await prisma.workflowStep.updateMany({
      where: {
        workflowId,
        stepNumber: { gt: snapshot.stepNumber }
      },
      data: {
        status: 'pending',
        startedAt: null,
        completedAt: null,
        output: null
      }
    });

    return {
      stepNumber: snapshot.stepNumber,
      state: snapshot.state as Record<string, unknown>,
      files: snapshot.files as Array<{ path: string; content: string }>,
      checksum: snapshot.checksum
    };
  }

  /**
   * Rollback to previous step
   */
  async rollbackToPreviousStep(workflowId: string): Promise<WorkflowSnapshot | null> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId }
    });

    if (!workflow || workflow.currentStep <= 1) {
      return null;
    }

    const previousStep = workflow.currentStep - 1;

    // Find snapshot for previous step
    const snapshot = await prisma.workflowSnapshot.findFirst({
      where: {
        workflowId,
        stepNumber: previousStep
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!snapshot) {
      throw new Error('No snapshot found for previous step');
    }

    return await this.rollbackToSnapshot(workflowId, snapshot.id);
  }

  /**
   * Compare two snapshots
   */
  async compareSnapshots(
    snapshotId1: string,
    snapshotId2: string
  ): Promise<{
    stateChanges: Array<{ key: string; before: unknown; after: unknown }>;
    fileChanges: Array<{ path: string; change: 'added' | 'modified' | 'deleted' }>;
  }> {
    const [snapshot1, snapshot2] = await Promise.all([
      prisma.workflowSnapshot.findUnique({ where: { id: snapshotId1 } }),
      prisma.workflowSnapshot.findUnique({ where: { id: snapshotId2 } })
    ]);

    if (!snapshot1 || !snapshot2) {
      throw new Error('One or both snapshots not found');
    }

    const state1 = snapshot1.state as Record<string, unknown>;
    const state2 = snapshot2.state as Record<string, unknown>;
    const files1 = snapshot1.files as Array<{ path: string; content: string }>;
    const files2 = snapshot2.files as Array<{ path: string; content: string }>;

    // Compare state
    const stateChanges: Array<{ key: string; before: unknown; after: unknown }> = [];
    const allKeys = new Set([...Object.keys(state1), ...Object.keys(state2)]);

    for (const key of allKeys) {
      if (JSON.stringify(state1[key]) !== JSON.stringify(state2[key])) {
        stateChanges.push({
          key,
          before: state1[key],
          after: state2[key]
        });
      }
    }

    // Compare files
    const fileChanges: Array<{ path: string; change: 'added' | 'modified' | 'deleted' }> = [];
    const file1Paths = new Set(files1.map(f => f.path));
    const file2Paths = new Set(files2.map(f => f.path));

    for (const file of files2) {
      if (!file1Paths.has(file.path)) {
        fileChanges.push({ path: file.path, change: 'added' });
      } else {
        const file1 = files1.find(f => f.path === file.path);
        if (file1 && file1.content !== file.content) {
          fileChanges.push({ path: file.path, change: 'modified' });
        }
      }
    }

    for (const file of files1) {
      if (!file2Paths.has(file.path)) {
        fileChanges.push({ path: file.path, change: 'deleted' });
      }
    }

    return { stateChanges, fileChanges };
  }

  /**
   * Delete old snapshots
   */
  async cleanupOldSnapshots(
    workflowId: string,
    keepCount: number = 10
  ): Promise<number> {
    const snapshots = await prisma.workflowSnapshot.findMany({
      where: { workflowId },
      orderBy: { createdAt: 'desc' },
      select: { id: true }
    });

    if (snapshots.length <= keepCount) {
      return 0;
    }

    const toDelete = snapshots.slice(keepCount).map(s => s.id);

    await prisma.workflowSnapshot.deleteMany({
      where: {
        id: { in: toDelete }
      }
    });

    return toDelete.length;
  }

  /**
   * Verify snapshot integrity
   */
  async verifySnapshot(snapshotId: string): Promise<boolean> {
    const snapshot = await prisma.workflowSnapshot.findUnique({
      where: { id: snapshotId }
    });

    if (!snapshot) {
      return false;
    }

    const stateStr = JSON.stringify({
      state: snapshot.state,
      files: snapshot.files
    });
    const checksum = crypto.createHash('sha256').update(stateStr).digest('hex');

    return checksum === snapshot.checksum;
  }
}

// Export singleton instance
export const rollbackService = new RollbackService();
