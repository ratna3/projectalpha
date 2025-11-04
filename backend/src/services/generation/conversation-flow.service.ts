import { prisma } from '../../config/database';

export interface ConversationStep {
  number: number;
  type: 'gather_requirements' | 'generate_code' | 'refine_code' | 'confirm' | 'apply';
  title: string;
  description?: string;
  required: boolean;
  dependencies?: number[]; // Step numbers that must be completed first
}

export interface WorkflowState {
  currentStep: number;
  completed: boolean[];
  context: Record<string, unknown>;
  history: StepHistory[];
}

export interface StepHistory {
  stepNumber: number;
  timestamp: number;
  action: string;
  details?: unknown;
}

export interface FlowDefinition {
  name: string;
  description?: string;
  steps: ConversationStep[];
}

/**
 * Conversation Flow Service
 * Manages multi-step generation workflows with state tracking
 */
export class ConversationFlowService {
  /**
   * Predefined workflow templates
   */
  private readonly flowTemplates: Record<string, FlowDefinition> = {
    'full-stack-app': {
      name: 'Full Stack Application',
      description: 'Complete workflow for generating a full-stack application',
      steps: [
        {
          number: 1,
          type: 'gather_requirements',
          title: 'Gather Requirements',
          description: 'Ask questions to understand the application needs',
          required: true
        },
        {
          number: 2,
          type: 'confirm',
          title: 'Review Requirements',
          description: 'Confirm extracted requirements with user',
          required: true,
          dependencies: [1]
        },
        {
          number: 3,
          type: 'generate_code',
          title: 'Generate Code',
          description: 'Generate initial codebase based on requirements',
          required: true,
          dependencies: [2]
        },
        {
          number: 4,
          type: 'refine_code',
          title: 'Refine & Improve',
          description: 'Iteratively refine generated code based on feedback',
          required: false,
          dependencies: [3]
        },
        {
          number: 5,
          type: 'confirm',
          title: 'Final Review',
          description: 'Review all changes before applying',
          required: true,
          dependencies: [3]
        },
        {
          number: 6,
          type: 'apply',
          title: 'Apply Changes',
          description: 'Apply generated code to project',
          required: true,
          dependencies: [5]
        }
      ]
    },
    'component-generation': {
      name: 'Component Generation',
      description: 'Generate a single UI component',
      steps: [
        {
          number: 1,
          type: 'gather_requirements',
          title: 'Component Requirements',
          description: 'Gather component specifications',
          required: true
        },
        {
          number: 2,
          type: 'generate_code',
          title: 'Generate Component',
          description: 'Generate component code',
          required: true,
          dependencies: [1]
        },
        {
          number: 3,
          type: 'refine_code',
          title: 'Refine Component',
          description: 'Improve component based on feedback',
          required: false,
          dependencies: [2]
        },
        {
          number: 4,
          type: 'apply',
          title: 'Add to Project',
          description: 'Add component to project files',
          required: true,
          dependencies: [2]
        }
      ]
    },
    'api-generation': {
      name: 'API Endpoint Generation',
      description: 'Generate API endpoints with validation',
      steps: [
        {
          number: 1,
          type: 'gather_requirements',
          title: 'API Requirements',
          description: 'Define API endpoints and data models',
          required: true
        },
        {
          number: 2,
          type: 'generate_code',
          title: 'Generate API',
          description: 'Generate routes, controllers, and models',
          required: true,
          dependencies: [1]
        },
        {
          number: 3,
          type: 'confirm',
          title: 'Review API',
          description: 'Review generated API structure',
          required: true,
          dependencies: [2]
        },
        {
          number: 4,
          type: 'apply',
          title: 'Apply API',
          description: 'Add API to project',
          required: true,
          dependencies: [3]
        }
      ]
    }
  };

  /**
   * Create a new workflow
   */
  async createWorkflow(
    projectId: string,
    userId: string,
    flowType: string = 'full-stack-app',
    customSteps?: ConversationStep[]
  ): Promise<string> {
    const flow = customSteps 
      ? { name: 'Custom Workflow', description: 'Custom generation workflow', steps: customSteps }
      : this.flowTemplates[flowType];

    if (!flow) {
      throw new Error(`Unknown flow type: ${flowType}`);
    }

    // Create workflow
    const workflow = await prisma.generationWorkflow.create({
      data: {
        projectId,
        userId,
        name: flow.name,
        description: flow.description,
        totalSteps: flow.steps.length,
        context: {
          flowType,
          state: 'initialized'
        }
      }
    });

    // Create workflow steps
    await Promise.all(
      flow.steps.map(step =>
        prisma.workflowStep.create({
          data: {
            workflowId: workflow.id,
            stepNumber: step.number,
            stepType: step.type,
            title: step.title,
            description: step.description,
            input: {
              required: step.required,
              dependencies: step.dependencies || []
            }
          }
        })
      )
    );

    return workflow.id;
  }

  /**
   * Get workflow state
   */
  async getWorkflowState(workflowId: string): Promise<WorkflowState> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: {
          orderBy: { stepNumber: 'asc' }
        }
      }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const completed = workflow.steps.map(step => step.status === 'completed');
    const history: StepHistory[] = workflow.steps
      .filter(step => step.completedAt)
      .map(step => ({
        stepNumber: step.stepNumber,
        timestamp: step.completedAt!.getTime(),
        action: step.stepType,
        details: step.output
      }));

    return {
      currentStep: workflow.currentStep,
      completed,
      context: (workflow.context as Record<string, unknown>) || {},
      history
    };
  }

  /**
   * Advance to next step
   */
  async advanceStep(workflowId: string): Promise<number> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: {
          orderBy: { stepNumber: 'asc' }
        }
      }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    // Mark current step as completed
    const currentStep = workflow.steps.find(s => s.stepNumber === workflow.currentStep);
    if (currentStep && currentStep.status !== 'completed') {
      await prisma.workflowStep.update({
        where: { id: currentStep.id },
        data: {
          status: 'completed',
          completedAt: new Date()
        }
      });
    }

    // Find next step
    const nextStepNumber = workflow.currentStep + 1;
    const nextStep = workflow.steps.find(s => s.stepNumber === nextStepNumber);

    if (!nextStep) {
      // Workflow complete
      await prisma.generationWorkflow.update({
        where: { id: workflowId },
        data: {
          status: 'completed',
          completedAt: new Date()
        }
      });
      return -1; // Indicates completion
    }

    // Check dependencies
    const input = nextStep.input as { dependencies?: number[] };
    if (input?.dependencies?.length) {
      const completedSteps = workflow.steps
        .filter(s => s.status === 'completed')
        .map(s => s.stepNumber);

      const unmetDependencies = input.dependencies.filter(
        dep => !completedSteps.includes(dep)
      );

      if (unmetDependencies.length > 0) {
        throw new Error(
          `Cannot advance: unmet dependencies (steps ${unmetDependencies.join(', ')})`
        );
      }
    }

    // Update workflow
    await prisma.generationWorkflow.update({
      where: { id: workflowId },
      data: {
        currentStep: nextStepNumber
      }
    });

    // Mark next step as in progress
    await prisma.workflowStep.update({
      where: { id: nextStep.id },
      data: {
        status: 'in_progress',
        startedAt: new Date()
      }
    });

    return nextStepNumber;
  }

  /**
   * Go back to previous step
   */
  async goBackStep(workflowId: string): Promise<number> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    if (workflow.currentStep <= 1) {
      throw new Error('Already at first step');
    }

    const previousStep = workflow.currentStep - 1;

    await prisma.generationWorkflow.update({
      where: { id: workflowId },
      data: {
        currentStep: previousStep
      }
    });

    return previousStep;
  }

  /**
   * Update step output
   */
  async updateStepOutput(
    workflowId: string,
    stepNumber: number,
    output: unknown
  ): Promise<void> {
    const step = await prisma.workflowStep.findFirst({
      where: {
        workflowId,
        stepNumber
      }
    });

    if (!step) {
      throw new Error('Step not found');
    }

    await prisma.workflowStep.update({
      where: { id: step.id },
      data: {
        output: output as object
      }
    });
  }

  /**
   * Update workflow context
   */
  async updateContext(
    workflowId: string,
    updates: Record<string, unknown>
  ): Promise<void> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const currentContext = (workflow.context as Record<string, unknown>) || {};

    await prisma.generationWorkflow.update({
      where: { id: workflowId },
      data: {
        context: {
          ...currentContext,
          ...updates
        }
      }
    });
  }

  /**
   * Get current step details
   */
  async getCurrentStep(workflowId: string): Promise<ConversationStep | null> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        steps: {
          where: {
            stepNumber: {
              gte: 1
            }
          },
          orderBy: { stepNumber: 'asc' }
        }
      }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const step = workflow.steps.find(s => s.stepNumber === workflow.currentStep);
    
    if (!step) {
      return null;
    }

    const input = step.input as { required?: boolean; dependencies?: number[] };

    return {
      number: step.stepNumber,
      type: step.stepType as ConversationStep['type'],
      title: step.title,
      description: step.description || undefined,
      required: input?.required ?? true,
      dependencies: input?.dependencies
    };
  }

  /**
   * Skip optional step
   */
  async skipStep(workflowId: string, stepNumber: number): Promise<void> {
    const step = await prisma.workflowStep.findFirst({
      where: {
        workflowId,
        stepNumber
      }
    });

    if (!step) {
      throw new Error('Step not found');
    }

    const input = step.input as { required?: boolean };
    if (input?.required) {
      throw new Error('Cannot skip required step');
    }

    await prisma.workflowStep.update({
      where: { id: step.id },
      data: {
        status: 'skipped',
        completedAt: new Date()
      }
    });
  }

  /**
   * Cancel workflow
   */
  async cancelWorkflow(workflowId: string): Promise<void> {
    await prisma.generationWorkflow.update({
      where: { id: workflowId },
      data: {
        status: 'cancelled',
        completedAt: new Date()
      }
    });
  }

  /**
   * Get available flow templates
   */
  getFlowTemplates(): Array<{ type: string; definition: FlowDefinition }> {
    return Object.entries(this.flowTemplates).map(([type, definition]) => ({
      type,
      definition
    }));
  }
}

// Export singleton instance
export const conversationFlowService = new ConversationFlowService();
