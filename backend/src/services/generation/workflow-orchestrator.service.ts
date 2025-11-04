import { prisma } from '../../config/database';
import { conversationFlowService } from './conversation-flow.service';
import { requirementGatheringService } from './requirement-gathering.service';
import { iterativeRefinementService } from './iterative-refinement.service';
import { confirmationService } from './confirmation.service';
import { rollbackService } from './rollback.service';
import { GeminiService } from '../ai/gemini.service';

export interface WorkflowStartOptions {
  projectId: string;
  userId: string;
  flowType: 'full-stack-app' | 'component-generation' | 'api-generation';
  initialContext?: Record<string, unknown>;
}

export interface StepExecutionResult {
  stepNumber: number;
  status: 'completed' | 'failed' | 'requires_confirmation';
  output?: unknown;
  confirmationId?: string;
  error?: string;
}

/**
 * Workflow Orchestrator
 * Coordinates all generation services and manages the complete workflow lifecycle
 */
export class WorkflowOrchestrator {
  private geminiService: GeminiService;

  constructor() {
    this.geminiService = new GeminiService();
  }

  /**
   * Start new generation workflow
   */
  async startWorkflow(options: WorkflowStartOptions): Promise<string> {
    const workflowId = await conversationFlowService.createWorkflow(
      options.projectId,
      options.userId,
      options.flowType
    );

    if (options.initialContext) {
      await conversationFlowService.updateContext(workflowId, options.initialContext);
    }

    // Create initial snapshot
    await rollbackService.createSnapshot(workflowId, 0, options.initialContext || {}, []);

    return workflowId;
  }

  /**
   * Execute current step in workflow
   */
  async executeCurrentStep(workflowId: string): Promise<StepExecutionResult> {
    const currentStep = await conversationFlowService.getCurrentStep(workflowId);

    if (!currentStep) {
      throw new Error('No current step found');
    }

    try {
      let result: StepExecutionResult;

      switch (currentStep.type) {
        case 'gather_requirements':
          result = await this.executeRequirementGathering(workflowId, currentStep);
          break;

        case 'generate_code':
          result = await this.executeCodeGeneration(workflowId, currentStep);
          break;

        case 'refine_code':
          result = await this.executeCodeRefinement(workflowId, currentStep);
          break;

        case 'confirm':
          result = await this.executeConfirmation(workflowId, currentStep);
          break;

        case 'apply':
          result = await this.executeApply(workflowId, currentStep);
          break;

        default:
          throw new Error(`Unknown step type: ${currentStep.type}`);
      }

      // Update step status
      await prisma.workflowStep.update({
        where: {
          workflowId_stepNumber: {
            workflowId,
            stepNumber: currentStep.number
          }
        },
        data: {
          status: result.status === 'completed' ? 'completed' : 'in_progress',
          output: result.output ? JSON.stringify(result.output) : null,
          completedAt: result.status === 'completed' ? new Date() : null
        }
      });

      return result;
    } catch (error) {
      // Mark step as failed
      await prisma.workflowStep.update({
        where: {
          workflowId_stepNumber: {
            workflowId,
            stepNumber: currentStep.number
          }
        },
        data: {
          status: 'failed',
          output: JSON.stringify({ error: (error as Error).message })
        }
      });

      return {
        stepNumber: currentStep.number,
        status: 'failed',
        error: (error as Error).message
      };
    }
  }

  /**
   * Execute requirement gathering step
   */
  private async executeRequirementGathering(
    workflowId: string,
    step: any
  ): Promise<StepExecutionResult> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const context = workflow.context as Record<string, unknown>;
    const projectType = (context.projectType as string) || 'web-app';

    // Generate questions
    const questions = await requirementGatheringService.generateQuestions(projectType, context);

    return {
      stepNumber: step.number,
      status: 'requires_confirmation',
      output: { questions }
    };
  }

  /**
   * Submit requirement answers
   */
  async submitRequirements(
    workflowId: string,
    answers: Record<string, unknown>
  ): Promise<void> {
    const currentStep = await conversationFlowService.getCurrentStep(workflowId);

    if (!currentStep || currentStep.type !== 'gather_requirements') {
      throw new Error('Not in requirement gathering step');
    }

    // Extract requirements from answers
    const conversation = JSON.stringify(answers);
    const requirements = await requirementGatheringService.extractRequirements(
      workflowId,
      conversation
    );

    // Update workflow context
    await conversationFlowService.updateContext(workflowId, {
      requirements,
      answers
    });

    // Update step output
    await conversationFlowService.updateStepOutput(currentStep.number, workflowId, {
      answers,
      requirements
    });

    // Advance to next step
    await conversationFlowService.advanceStep(workflowId);
  }

  /**
   * Execute code generation step
   */
  private async executeCodeGeneration(
    workflowId: string,
    step: any
  ): Promise<StepExecutionResult> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: { requirements: true }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const context = workflow.context as Record<string, unknown>;
    const requirements = workflow.requirements;

    // Build generation prompt
    const prompt = this.buildGenerationPrompt(context, requirements);

    // Generate code using AI
    const response = await this.geminiService.generateCode(prompt, {
      temperature: 0.4,
      maxTokens: 4000
    });

    // Create snapshot before generation
    await rollbackService.createSnapshot(workflowId, step.number, context, [
      { path: 'generated.ts', content: response.code }
    ]);

    return {
      stepNumber: step.number,
      status: 'completed',
      output: {
        code: response.code,
        explanation: response.explanation,
        files: response.files
      }
    };
  }

  /**
   * Execute code refinement step
   */
  private async executeCodeRefinement(
    workflowId: string,
    step: any
  ): Promise<StepExecutionResult> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: {
          where: { stepType: 'generate_code', status: 'completed' },
          orderBy: { stepNumber: 'desc' },
          take: 1
        }
      }
    });

    if (!workflow || !workflow.steps[0]) {
      throw new Error('No generated code found');
    }

    const generatedStep = workflow.steps[0];
    const output = generatedStep.output ? JSON.parse(generatedStep.output) : {};
    const code = output.code || '';

    // Refine code
    const refinement = await iterativeRefinementService.refineCode(workflowId, code);

    return {
      stepNumber: step.number,
      status: 'completed',
      output: refinement
    };
  }

  /**
   * Execute confirmation step
   */
  private async executeConfirmation(
    workflowId: string,
    step: any
  ): Promise<StepExecutionResult> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: {
          where: { status: 'completed' },
          orderBy: { stepNumber: 'desc' }
        }
      }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    // Collect files for preview
    const files: Array<{ path: string; before: string; after: string }> = [];

    for (const completedStep of workflow.steps) {
      if (completedStep.output) {
        const output = JSON.parse(completedStep.output);
        if (output.files) {
          files.push(...output.files);
        }
      }
    }

    // Generate preview
    const preview = await confirmationService.generatePreview(files);

    // Create confirmation request
    const confirmationId = await confirmationService.createConfirmation(workflowId, {
      stepNumber: step.number,
      confirmationType: 'code_preview',
      previewData: preview
    });

    return {
      stepNumber: step.number,
      status: 'requires_confirmation',
      confirmationId
    };
  }

  /**
   * Handle confirmation response
   */
  async handleConfirmation(
    confirmationId: string,
    userId: string,
    approved: boolean,
    feedback?: string
  ): Promise<void> {
    if (approved) {
      await confirmationService.approve(confirmationId, userId, feedback);

      // Get confirmation to find workflow
      const confirmation = await prisma.confirmation.findUnique({
        where: { id: confirmationId }
      });

      if (confirmation) {
        // Advance workflow
        await conversationFlowService.advanceStep(confirmation.workflowId);
      }
    } else {
      await confirmationService.reject(confirmationId, userId, feedback || 'User rejected');

      // User can choose to go back or cancel
    }
  }

  /**
   * Execute apply step
   */
  private async executeApply(workflowId: string, step: any): Promise<StepExecutionResult> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: {
          where: { status: 'completed' },
          orderBy: { stepNumber: 'asc' }
        }
      }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    // Collect all generated files
    const allFiles: Array<{ path: string; content: string }> = [];

    for (const completedStep of workflow.steps) {
      if (completedStep.output) {
        const output = JSON.parse(completedStep.output);
        if (output.refinedCode) {
          allFiles.push({
            path: 'generated.ts',
            content: output.refinedCode
          });
        } else if (output.code) {
          allFiles.push({
            path: 'generated.ts',
            content: output.code
          });
        }
      }
    }

    // Create final snapshot
    await rollbackService.createSnapshot(
      workflowId,
      step.number,
      workflow.context as Record<string, unknown>,
      allFiles,
      'Final Snapshot'
    );

    // Mark workflow as completed
    await prisma.generationWorkflow.update({
      where: { id: workflowId },
      data: { status: 'completed' }
    });

    return {
      stepNumber: step.number,
      status: 'completed',
      output: { files: allFiles }
    };
  }

  /**
   * Rollback workflow to previous step
   */
  async rollback(workflowId: string): Promise<void> {
    await rollbackService.rollbackToPreviousStep(workflowId);
    await conversationFlowService.goBackStep(workflowId);
  }

  /**
   * Cancel workflow
   */
  async cancelWorkflow(workflowId: string): Promise<void> {
    await conversationFlowService.cancelWorkflow(workflowId);
  }

  /**
   * Get workflow status
   */
  async getWorkflowStatus(workflowId: string) {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: { orderBy: { stepNumber: 'asc' } },
        requirements: true,
        confirmations: { where: { status: 'pending' } }
      }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const state = await conversationFlowService.getWorkflowState(workflowId);

    return {
      id: workflow.id,
      status: workflow.status,
      currentStep: workflow.currentStep,
      totalSteps: workflow.totalSteps,
      state,
      requirements: workflow.requirements,
      pendingConfirmations: workflow.confirmations
    };
  }

  /**
   * Build generation prompt from context and requirements
   */
  private buildGenerationPrompt(
    context: Record<string, unknown>,
    requirements: any[]
  ): string {
    const reqText = requirements.map(r => `- ${r.name}: ${r.description}`).join('\n');

    return `
Generate code based on the following requirements:

${reqText}

Context: ${JSON.stringify(context, null, 2)}

Provide:
1. Complete, working code
2. Proper TypeScript types
3. Error handling
4. Comments for complex logic
5. Best practices and patterns

Return the response in JSON format:
{
  "code": "Complete code here",
  "explanation": "Brief explanation",
  "files": [{ "path": "file path", "content": "file content" }]
}
`;
  }
}

// Export singleton instance
export const workflowOrchestrator = new WorkflowOrchestrator();
