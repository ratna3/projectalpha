import { prisma } from '../../config/database';

export interface ConfirmationRequest {
  stepNumber: number;
  confirmationType: string;
  previewData: {
    changes: Array<{ file: string; diff: string }>;
    summary: string;
    warnings?: string[];
  };
}

export interface ConfirmationResult {
  id: string;
  status: string;
  feedback?: string;
  approvedAt?: Date;
  rejectedAt?: Date;
}

/**
 * Confirmation Service
 * Manages approval checkpoints in workflow steps
 */
export class ConfirmationService {
  /**
   * Create confirmation request
   */
  async createConfirmation(
    workflowId: string,
    request: ConfirmationRequest
  ): Promise<string> {
    const confirmation = await prisma.confirmation.create({
      data: {
        workflowId,
        stepNumber: request.stepNumber,
        confirmationType: request.confirmationType,
        previewData: request.previewData as object,
        status: 'pending'
      }
    });

    return confirmation.id;
  }

  /**
   * Approve confirmation
   */
  async approve(
    confirmationId: string,
    userId: string,
    feedback?: string
  ): Promise<ConfirmationResult> {
    const confirmation = await prisma.confirmation.update({
      where: { id: confirmationId },
      data: {
        status: 'approved',
        approvedBy: userId,
        approvedAt: new Date(),
        feedback
      }
    });

    return this.toResult(confirmation);
  }

  /**
   * Reject confirmation
   */
  async reject(
    confirmationId: string,
    userId: string,
    reason: string
  ): Promise<ConfirmationResult> {
    const confirmation = await prisma.confirmation.update({
      where: { id: confirmationId },
      data: {
        status: 'rejected',
        rejectedBy: userId,
        rejectedAt: new Date(),
        feedback: reason
      }
    });

    return this.toResult(confirmation);
  }

  /**
   * Get pending confirmations for workflow
   */
  async getPendingConfirmations(workflowId: string): Promise<ConfirmationResult[]> {
    const confirmations = await prisma.confirmation.findMany({
      where: {
        workflowId,
        status: 'pending'
      },
      orderBy: { stepNumber: 'asc' }
    });

    return confirmations.map(c => this.toResult(c));
  }

  /**
   * Get confirmation by ID
   */
  async getConfirmation(confirmationId: string): Promise<ConfirmationResult | null> {
    const confirmation = await prisma.confirmation.findUnique({
      where: { id: confirmationId }
    });

    return confirmation ? this.toResult(confirmation) : null;
  }

  /**
   * Generate preview for code changes
   */
  async generatePreview(
    files: Array<{ path: string; before: string; after: string }>
  ): Promise<{
    changes: Array<{ file: string; diff: string }>;
    summary: string;
    warnings: string[];
  }> {
    const changes = files.map(file => ({
      file: file.path,
      diff: this.generateDiff(file.before, file.after)
    }));

    const addedFiles = files.filter(f => !f.before).length;
    const modifiedFiles = files.filter(f => f.before && f.after).length;
    const deletedFiles = files.filter(f => f.before && !f.after).length;

    const summary = [
      addedFiles && `${addedFiles} file(s) added`,
      modifiedFiles && `${modifiedFiles} file(s) modified`,
      deletedFiles && `${deletedFiles} file(s) deleted`
    ]
      .filter(Boolean)
      .join(', ');

    const warnings: string[] = [];

    // Check for potentially dangerous changes
    files.forEach(file => {
      if (file.path.includes('package.json') && file.after.includes('dependencies')) {
        warnings.push('Dependencies will be modified - review carefully');
      }
      if (file.path.includes('.env')) {
        warnings.push('Environment variables will be changed');
      }
      if (file.after.includes('rm -rf') || file.after.includes('del /f')) {
        warnings.push('Potentially destructive commands detected');
      }
    });

    return { changes, summary, warnings };
  }

  /**
   * Generate simple diff between two strings
   */
  private generateDiff(before: string, after: string): string {
    if (!before) {
      return `+++ New file\n${after.split('\n').map(l => `+ ${l}`).join('\n')}`;
    }

    if (!after) {
      return `--- Deleted file\n${before.split('\n').map(l => `- ${l}`).join('\n')}`;
    }

    const beforeLines = before.split('\n');
    const afterLines = after.split('\n');
    const diff: string[] = [];

    let i = 0;
    let j = 0;

    while (i < beforeLines.length || j < afterLines.length) {
      if (i >= beforeLines.length) {
        diff.push(`+ ${afterLines[j]}`);
        j++;
      } else if (j >= afterLines.length) {
        diff.push(`- ${beforeLines[i]}`);
        i++;
      } else if (beforeLines[i] === afterLines[j]) {
        diff.push(`  ${beforeLines[i]}`);
        i++;
        j++;
      } else {
        diff.push(`- ${beforeLines[i]}`);
        diff.push(`+ ${afterLines[j]}`);
        i++;
        j++;
      }
    }

    return diff.join('\n');
  }

  /**
   * Convert database model to result
   */
  private toResult(confirmation: any): ConfirmationResult {
    return {
      id: confirmation.id,
      status: confirmation.status,
      feedback: confirmation.feedback || undefined,
      approvedAt: confirmation.approvedAt || undefined,
      rejectedAt: confirmation.rejectedAt || undefined
    };
  }
}

// Export singleton instance
export const confirmationService = new ConfirmationService();
