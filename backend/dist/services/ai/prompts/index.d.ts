/**
 * Prompt Templates
 * Centralized prompt engineering templates for different generation types
 */
import { GenerationType, PromptTemplate } from '../../types/ai.types';
export declare class PromptTemplates {
    private templates;
    constructor();
    private initializeTemplates;
    /**
     * Get a template by generation type
     */
    getTemplate(type: GenerationType): PromptTemplate;
    /**
     * Fill a template with variables
     */
    fillTemplate(template: PromptTemplate, variables: Record<string, string>): string;
    /**
     * List all available templates
     */
    listTemplates(): PromptTemplate[];
}
//# sourceMappingURL=index.d.ts.map