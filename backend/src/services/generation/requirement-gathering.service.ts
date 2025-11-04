import { prisma } from '../../config/database';
import { geminiService } from '../ai/gemini.service';

export interface RequirementQuestion {
  id: string;
  question: string;
  category: 'feature' | 'ui' | 'api' | 'database' | 'deployment';
  type: 'text' | 'choice' | 'multi-choice' | 'boolean';
  options?: string[];
  required: boolean;
  followUp?: string; // Question ID to ask based on answer
}

export interface ExtractedRequirement {
  category: string;
  name: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  metadata?: Record<string, unknown>;
}

/**
 * Requirement Gathering Service
 * Generates questions and extracts requirements from user responses
 */
export class RequirementGatheringService {
  /**
   * Generate requirement questions based on project type
   */
  async generateQuestions(
    projectType: string,
    context?: Record<string, unknown>
  ): Promise<RequirementQuestion[]> {
    const prompt = `Generate requirement gathering questions for a ${projectType} project.
${context ? `Context: ${JSON.stringify(context)}` : ''}

Generate 5-10 targeted questions to understand:
1. Core features and functionality
2. User interface preferences
3. API requirements
4. Database needs
5. Deployment preferences

Return as JSON array with structure:
{
  "id": "unique_id",
  "question": "Question text",
  "category": "feature|ui|api|database|deployment",
  "type": "text|choice|multi-choice|boolean",
  "options": ["option1", "option2"], // if applicable
  "required": true|false
}`;

    try {
      const response = await geminiService.generateText(prompt, []);
      const questions = JSON.parse(response);
      return Array.isArray(questions) ? questions : [];
    } catch (error) {
      // Fallback to default questions
      return this.getDefaultQuestions(projectType);
    }
  }

  /**
   * Extract requirements from conversation
   */
  async extractRequirements(
    workflowId: string,
    conversation: Array<{ role: string; content: string }>
  ): Promise<ExtractedRequirement[]> {
    const conversationText = conversation
      .map(msg => `${msg.role}: ${msg.content}`)
      .join('\n');

    const prompt = `Analyze this conversation and extract structured requirements:

${conversationText}

Extract requirements as JSON array with structure:
{
  "category": "feature|ui|api|database|deployment",
  "name": "Requirement name",
  "description": "Detailed description",
  "priority": "low|medium|high|critical",
  "metadata": { additional context }
}`;

    try {
      const response = await geminiService.generateText(prompt, []);
      const requirements = JSON.parse(response);
      
      // Save to database
      if (Array.isArray(requirements)) {
        await Promise.all(
          requirements.map((req: ExtractedRequirement) =>
            prisma.requirement.create({
              data: {
                workflowId,
                category: req.category,
                name: req.name,
                description: req.description,
                priority: req.priority,
                metadata: req.metadata as object || {},
                extractedBy: 'ai'
              }
            })
          )
        );
        
        return requirements;
      }

      return [];
    } catch (error) {
      console.error('Failed to extract requirements:', error);
      return [];
    }
  }

  /**
   * Validate requirements with user
   */
  async validateRequirements(
    workflowId: string,
    requirementIds: string[],
    userId: string
  ): Promise<void> {
    await prisma.requirement.updateMany({
      where: {
        id: { in: requirementIds },
        workflowId
      },
      data: {
        status: 'approved',
        validatedBy: userId,
        validatedAt: new Date()
      }
    });
  }

  /**
   * Get requirements for workflow
   */
  async getRequirements(workflowId: string): Promise<ExtractedRequirement[]> {
    const requirements = await prisma.requirement.findMany({
      where: { workflowId },
      orderBy: { createdAt: 'asc' }
    });

    return requirements.map(req => ({
      category: req.category,
      name: req.name,
      description: req.description,
      priority: req.priority as 'low' | 'medium' | 'high' | 'critical',
      metadata: (req.metadata as Record<string, unknown>) || {}
    }));
  }

  /**
   * Default questions for common project types
   */
  private getDefaultQuestions(projectType: string): RequirementQuestion[] {
    const commonQuestions: RequirementQuestion[] = [
      {
        id: 'app_name',
        question: 'What is the name of your application?',
        category: 'feature',
        type: 'text',
        required: true
      },
      {
        id: 'app_description',
        question: 'Provide a brief description of your application',
        category: 'feature',
        type: 'text',
        required: true
      },
      {
        id: 'primary_features',
        question: 'What are the main features you need?',
        category: 'feature',
        type: 'multi-choice',
        options: [
          'User Authentication',
          'Data Management',
          'Real-time Updates',
          'File Upload',
          'Notifications',
          'Analytics'
        ],
        required: true
      },
      {
        id: 'ui_framework',
        question: 'Which UI framework would you prefer?',
        category: 'ui',
        type: 'choice',
        options: ['React', 'Vue', 'Angular', 'Svelte'],
        required: true
      },
      {
        id: 'styling',
        question: 'How would you like to style your application?',
        category: 'ui',
        type: 'choice',
        options: ['TailwindCSS', 'CSS Modules', 'Styled Components', 'Material-UI'],
        required: true
      },
      {
        id: 'api_type',
        question: 'What type of API do you need?',
        category: 'api',
        type: 'choice',
        options: ['REST', 'GraphQL', 'Both'],
        required: true
      },
      {
        id: 'database',
        question: 'Which database would you like to use?',
        category: 'database',
        type: 'choice',
        options: ['PostgreSQL', 'MySQL', 'MongoDB', 'SQLite'],
        required: true
      },
      {
        id: 'deployment',
        question: 'Where do you plan to deploy?',
        category: 'deployment',
        type: 'choice',
        options: ['Vercel', 'Netlify', 'AWS', 'Docker', 'Not sure yet'],
        required: false
      }
    ];

    return commonQuestions;
  }
}

// Export singleton instance
export const requirementGatheringService = new RequirementGatheringService();
