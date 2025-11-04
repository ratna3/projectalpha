import { prisma } from '../../config/database';
import { geminiService } from '../ai/gemini.service';

export interface RefinementSuggestion {
  type: 'improvement' | 'fix' | 'optimization';
  description: string;
  code?: string;
  priority: 'low' | 'medium' | 'high';
}

export interface RefinementResult {
  originalCode: string;
  refinedCode: string;
  suggestions: RefinementSuggestion[];
  appliedChanges: string[];
}

/**
 * Iterative Refinement Service
 * Handles code improvement cycles with AI-powered suggestions
 */
export class IterativeRefinementService {
  /**
   * Refine generated code
   */
  async refineCode(
    workflowId: string,
    code: string,
    feedback?: string
  ): Promise<RefinementResult> {
    const workflow = await prisma.generationWorkflow.findUnique({
      where: { id: workflowId },
      include: {
        requirements: true,
        steps: {
          where: { status: 'completed' },
          orderBy: { stepNumber: 'desc' },
          take: 1
        }
      }
    });

    if (!workflow) {
      throw new Error('Workflow not found');
    }

    const context = workflow.context as Record<string, unknown>;
    const lastStep = workflow.steps[0];

    // Generate refinement suggestions using AI
    const suggestions = await this.generateSuggestions(code, context, feedback);

    // Apply high-priority suggestions automatically
    const { refinedCode, appliedChanges } = await this.applySuggestions(
      code,
      suggestions.filter(s => s.priority === 'high' && s.code)
    );

    // Update workflow step with refinement
    if (lastStep) {
      await prisma.workflowStep.update({
        where: { id: lastStep.id },
        data: {
          output: JSON.stringify({ refinedCode, suggestions, appliedChanges })
        }
      });
    }

    return {
      originalCode: code,
      refinedCode,
      suggestions,
      appliedChanges
    };
  }

  /**
   * Generate improvement suggestions using AI
   */
  async generateSuggestions(
    code: string,
    context: Record<string, unknown>,
    feedback?: string
  ): Promise<RefinementSuggestion[]> {
    const prompt = `
Analyze the following code and provide improvement suggestions.

Code:
\`\`\`
${code}
\`\`\`

Context: ${JSON.stringify(context, null, 2)}

${feedback ? `User Feedback: ${feedback}` : ''}

Provide suggestions in the following JSON format:
{
  "suggestions": [
    {
      "type": "improvement|fix|optimization",
      "description": "Description of the suggestion",
      "code": "Improved code snippet (if applicable)",
      "priority": "low|medium|high"
    }
  ]
}

Focus on:
1. Code quality and best practices
2. Performance optimizations
3. Security vulnerabilities
4. Error handling
5. Type safety
6. Code readability
`;

    const response = await geminiService.generateCode(prompt, {
      temperature: 0.3,
      maxTokens: 2000
    });

    try {
      const parsed = JSON.parse(response.code);
      return parsed.suggestions || [];
    } catch (error) {
      // Fallback: extract suggestions from text
      return this.extractSuggestionsFromText(response.code);
    }
  }

  /**
   * Apply suggestions to code
   */
  async applySuggestions(
    code: string,
    suggestions: RefinementSuggestion[]
  ): Promise<{ refinedCode: string; appliedChanges: string[] }> {
    let refinedCode = code;
    const appliedChanges: string[] = [];

    for (const suggestion of suggestions) {
      if (suggestion.code) {
        try {
          // Use AI to intelligently merge the suggestion
          const mergePrompt = `
Original Code:
\`\`\`
${refinedCode}
\`\`\`

Suggested Change:
${suggestion.description}

New Code Snippet:
\`\`\`
${suggestion.code}
\`\`\`

Merge the suggested code into the original code appropriately.
Return ONLY the complete merged code without explanations.
`;

          const mergeResponse = await geminiService.generateCode(mergePrompt, {
            temperature: 0.2,
            maxTokens: 4000
          });

          refinedCode = mergeResponse.code;
          appliedChanges.push(suggestion.description);
        } catch (error) {
          console.error('Failed to apply suggestion:', suggestion.description, error);
        }
      }
    }

    return { refinedCode, appliedChanges };
  }

  /**
   * Compare two versions of code
   */
  async compareDiffs(
    before: string,
    after: string
  ): Promise<{
    additions: number;
    deletions: number;
    changes: Array<{ line: number; type: 'add' | 'delete' | 'modify'; content: string }>;
  }> {
    const beforeLines = before.split('\n');
    const afterLines = after.split('\n');

    let additions = 0;
    let deletions = 0;
    const changes: Array<{ line: number; type: 'add' | 'delete' | 'modify'; content: string }> =
      [];

    let i = 0;
    let j = 0;
    let lineNum = 0;

    while (i < beforeLines.length || j < afterLines.length) {
      lineNum++;

      if (i >= beforeLines.length) {
        // Addition
        additions++;
        changes.push({
          line: lineNum,
          type: 'add',
          content: afterLines[j]
        });
        j++;
      } else if (j >= afterLines.length) {
        // Deletion
        deletions++;
        changes.push({
          line: lineNum,
          type: 'delete',
          content: beforeLines[i]
        });
        i++;
      } else if (beforeLines[i] === afterLines[j]) {
        // No change
        i++;
        j++;
      } else {
        // Modification
        changes.push({
          line: lineNum,
          type: 'modify',
          content: `- ${beforeLines[i]}\n+ ${afterLines[j]}`
        });
        i++;
        j++;
      }
    }

    return { additions, deletions, changes };
  }

  /**
   * Get refinement history for workflow
   */
  async getRefinementHistory(workflowId: string): Promise<
    Array<{
      stepNumber: number;
      timestamp: Date;
      suggestions: RefinementSuggestion[];
      appliedChanges: string[];
    }>
  > {
    const steps = await prisma.workflowStep.findMany({
      where: {
        workflowId,
        stepType: 'refine_code',
        status: 'completed'
      },
      orderBy: { stepNumber: 'asc' }
    });

    return steps.map(step => {
      const output = step.output ? (JSON.parse(step.output) as any) : {};
      return {
        stepNumber: step.stepNumber,
        timestamp: step.completedAt || step.createdAt,
        suggestions: output.suggestions || [],
        appliedChanges: output.appliedChanges || []
      };
    });
  }

  /**
   * Extract suggestions from AI response text
   */
  private extractSuggestionsFromText(text: string): RefinementSuggestion[] {
    const suggestions: RefinementSuggestion[] = [];

    // Simple extraction logic - looks for numbered points
    const lines = text.split('\n');
    let currentSuggestion: Partial<RefinementSuggestion> | null = null;

    for (const line of lines) {
      const trimmed = line.trim();

      if (/^\d+\./.test(trimmed)) {
        // Start of new suggestion
        if (currentSuggestion) {
          suggestions.push(currentSuggestion as RefinementSuggestion);
        }

        currentSuggestion = {
          type: 'improvement',
          description: trimmed.replace(/^\d+\.\s*/, ''),
          priority: 'medium'
        };
      } else if (currentSuggestion && trimmed) {
        currentSuggestion.description += ' ' + trimmed;
      }
    }

    if (currentSuggestion) {
      suggestions.push(currentSuggestion as RefinementSuggestion);
    }

    return suggestions;
  }
}

// Export singleton instance
export const iterativeRefinementService = new IterativeRefinementService();
