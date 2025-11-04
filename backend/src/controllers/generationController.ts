import { Request, Response, NextFunction } from 'express';
import { workflowOrchestrator } from '../services/generation/workflow-orchestrator.service';
import { conversationFlowService } from '../services/generation/conversation-flow.service';
import { requirementGatheringService } from '../services/generation/requirement-gathering.service';
import { confirmationService } from '../services/generation/confirmation.service';
import { rollbackService } from '../services/generation/rollback.service';
import { iterativeRefinementService } from '../services/generation/iterative-refinement.service';

/**
 * Generation Controller
 * Handles multi-step code generation workflows
 */
export class GenerationController {
  /**
   * Start new workflow
   * POST /api/generation/workflows
   */
  async startWorkflow(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { projectId, flowType, initialContext } = req.body;
      const userId = (req as any).user.id;

      const workflowId = await workflowOrchestrator.startWorkflow({
        projectId,
        userId,
        flowType,
        initialContext
      });

      res.status(201).json({
        success: true,
        data: { workflowId }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get workflow status
   * GET /api/generation/workflows/:workflowId
   */
  async getWorkflowStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;

      const status = await workflowOrchestrator.getWorkflowStatus(workflowId);

      res.json({
        success: true,
        data: status
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Execute current step
   * POST /api/generation/workflows/:workflowId/execute
   */
  async executeStep(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;

      const result = await workflowOrchestrator.executeCurrentStep(workflowId);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Submit requirement answers
   * POST /api/generation/workflows/:workflowId/requirements
   */
  async submitRequirements(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;
      const { answers } = req.body;

      await workflowOrchestrator.submitRequirements(workflowId, answers);

      res.json({
        success: true,
        message: 'Requirements submitted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Advance to next step
   * POST /api/generation/workflows/:workflowId/advance
   */
  async advanceStep(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;

      const nextStep = await conversationFlowService.advanceStep(workflowId);

      res.json({
        success: true,
        data: { currentStep: nextStep }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Go back to previous step
   * POST /api/generation/workflows/:workflowId/back
   */
  async goBackStep(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;

      const prevStep = await conversationFlowService.goBackStep(workflowId);

      res.json({
        success: true,
        data: { currentStep: prevStep }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Skip current step
   * POST /api/generation/workflows/:workflowId/skip
   */
  async skipStep(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;
      const { stepNumber } = req.body;

      await conversationFlowService.skipStep(workflowId, stepNumber);

      res.json({
        success: true,
        message: 'Step skipped successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Handle confirmation
   * POST /api/generation/confirmations/:confirmationId
   */
  async handleConfirmation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { confirmationId } = req.params;
      const { approved, feedback } = req.body;
      const userId = (req as any).user.id;

      await workflowOrchestrator.handleConfirmation(confirmationId, userId, approved, feedback);

      res.json({
        success: true,
        message: approved ? 'Changes approved' : 'Changes rejected'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get pending confirmations
   * GET /api/generation/workflows/:workflowId/confirmations
   */
  async getPendingConfirmations(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { workflowId } = req.params;

      const confirmations = await confirmationService.getPendingConfirmations(workflowId);

      res.json({
        success: true,
        data: confirmations
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Refine code
   * POST /api/generation/workflows/:workflowId/refine
   */
  async refineCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;
      const { code, feedback } = req.body;

      const result = await iterativeRefinementService.refineCode(workflowId, code, feedback);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get refinement history
   * GET /api/generation/workflows/:workflowId/refinements
   */
  async getRefinementHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;

      const history = await iterativeRefinementService.getRefinementHistory(workflowId);

      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Create snapshot
   * POST /api/generation/workflows/:workflowId/snapshots
   */
  async createSnapshot(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;
      const { stepNumber, state, files, name } = req.body;

      const snapshotId = await rollbackService.createSnapshot(
        workflowId,
        stepNumber,
        state,
        files,
        name
      );

      res.status(201).json({
        success: true,
        data: { snapshotId }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get snapshots
   * GET /api/generation/workflows/:workflowId/snapshots
   */
  async getSnapshots(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;

      const snapshots = await rollbackService.getSnapshots(workflowId);

      res.json({
        success: true,
        data: snapshots
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Rollback to snapshot
   * POST /api/generation/workflows/:workflowId/rollback
   */
  async rollback(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;
      const { snapshotId } = req.body;

      if (snapshotId) {
        await rollbackService.rollbackToSnapshot(workflowId, snapshotId);
      } else {
        await workflowOrchestrator.rollback(workflowId);
      }

      res.json({
        success: true,
        message: 'Workflow rolled back successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cancel workflow
   * POST /api/generation/workflows/:workflowId/cancel
   */
  async cancelWorkflow(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { workflowId } = req.params;

      await workflowOrchestrator.cancelWorkflow(workflowId);

      res.json({
        success: true,
        message: 'Workflow cancelled successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get flow templates
   * GET /api/generation/templates
   */
  async getFlowTemplates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const templates = conversationFlowService.getFlowTemplates();

      res.json({
        success: true,
        data: templates
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get requirement questions
   * POST /api/generation/questions
   */
  async getQuestions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { projectType, context } = req.body;

      const questions = await requirementGatheringService.generateQuestions(
        projectType,
        context
      );

      res.json({
        success: true,
        data: questions
      });
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const generationController = new GenerationController();
