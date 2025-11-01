/**
 * AI Service Type Definitions
 * Defines interfaces and types for AI integration
 */
export declare enum AIProvider {
    GEMINI = "gemini",
    OPENAI = "openai",
    CLAUDE = "claude"
}
export declare enum GenerationType {
    COMPONENT = "component",
    API_ENDPOINT = "api_endpoint",
    DATABASE_SCHEMA = "database_schema",
    TYPESCRIPT_TYPES = "typescript_types",
    STYLES = "styles",
    FULL_STACK = "full_stack"
}
export interface AIMessage {
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
}
export interface ConversationContext {
    id: string;
    projectId: string;
    messages: AIMessage[];
    metadata: {
        techStack?: string[];
        projectStructure?: Record<string, any>;
        generatedFiles?: string[];
    };
}
export interface AIRequest {
    prompt: string;
    context?: ConversationContext;
    options?: {
        temperature?: number;
        maxTokens?: number;
        topP?: number;
        stopSequences?: string[];
    };
}
export interface AIResponse {
    content: string;
    provider: AIProvider;
    model: string;
    usage?: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    };
    metadata?: Record<string, any>;
}
export interface GenerationRequest {
    type: GenerationType;
    description: string;
    context?: {
        existingFiles?: string[];
        dependencies?: string[];
        techStack?: string[];
        userPreferences?: Record<string, any>;
    };
    conversationId?: string;
}
export interface GeneratedFile {
    path: string;
    content: string;
    language: string;
    description?: string;
}
export interface GeneratedCode {
    files: GeneratedFile[];
    dependencies?: {
        npm?: string[];
        types?: string[];
    };
    instructions?: string[];
    explanation?: string;
    validation?: {
        summary: {
            totalFiles: number;
            filesWithErrors: number;
            filesWithWarnings: number;
            totalErrors: number;
            totalWarnings: number;
        };
        fileValidations?: Map<string, unknown>;
    };
}
export interface PromptTemplate {
    name: string;
    template: string;
    variables: string[];
    description?: string;
}
export interface AIServiceConfig {
    provider: AIProvider;
    apiKey: string;
    model: string;
    defaultOptions?: {
        temperature?: number;
        maxTokens?: number;
        topP?: number;
    };
}
export interface IAIService {
    generate(request: AIRequest): Promise<AIResponse>;
    generateCode(request: GenerationRequest): Promise<GeneratedCode>;
    chat(message: string, context?: ConversationContext): Promise<AIResponse>;
    validateResponse(response: AIResponse): boolean;
}
//# sourceMappingURL=ai.types.d.ts.map