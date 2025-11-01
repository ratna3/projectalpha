/**
 * Template System Type Definitions
 *
 * Defines types for the template engine that generates code from reusable templates.
 */
/**
 * Template categories
 */
export declare enum TemplateCategory {
    COMPONENT = "component",
    API = "api",
    DATABASE = "database",
    CONFIG = "config",
    PROJECT = "project"
}
/**
 * Template metadata
 */
export interface TemplateMetadata {
    id: string;
    name: string;
    description: string;
    category: TemplateCategory;
    tags: string[];
    author?: string;
    version: string;
    variables: TemplateVariable[];
    examples?: TemplateExample[];
}
/**
 * Template variable definition
 */
export interface TemplateVariable {
    name: string;
    type: 'string' | 'boolean' | 'number' | 'array' | 'object';
    description: string;
    required: boolean;
    default?: unknown;
    validation?: {
        pattern?: string;
        min?: number;
        max?: number;
        enum?: unknown[];
    };
}
/**
 * Template usage example
 */
export interface TemplateExample {
    title: string;
    description: string;
    context: Record<string, unknown>;
    expectedOutput?: string;
}
/**
 * Template content
 */
export interface Template {
    metadata: TemplateMetadata;
    content: string;
    helpers?: Record<string, TemplateHelper>;
}
/**
 * Template helper function
 */
export type TemplateHelper = (...args: unknown[]) => string;
/**
 * Template rendering context
 */
export interface TemplateContext {
    [key: string]: unknown;
}
/**
 * Template rendering result
 */
export interface TemplateRenderResult {
    success: boolean;
    content?: string;
    errors?: TemplateError[];
    warnings?: TemplateWarning[];
    metadata: TemplateMetadata;
}
/**
 * Template error
 */
export interface TemplateError {
    type: 'syntax' | 'validation' | 'missing_variable' | 'runtime';
    message: string;
    variable?: string;
    line?: number;
    column?: number;
}
/**
 * Template warning
 */
export interface TemplateWarning {
    type: 'unused_variable' | 'deprecated' | 'performance';
    message: string;
    variable?: string;
}
/**
 * Component template context
 */
export interface ComponentTemplateContext extends TemplateContext {
    componentName: string;
    props?: ComponentProp[];
    useState?: StateHook[];
    useEffect?: EffectHook[];
    imports?: Import[];
    styling?: 'tailwind' | 'css' | 'styled' | 'none';
    typescript?: boolean;
    exportType?: 'default' | 'named';
}
/**
 * Component prop definition
 */
export interface ComponentProp {
    name: string;
    type: string;
    optional?: boolean;
    default?: string;
    description?: string;
}
/**
 * useState hook definition
 */
export interface StateHook {
    name: string;
    type: string;
    initialValue: string;
}
/**
 * useEffect hook definition
 */
export interface EffectHook {
    dependencies: string[];
    code: string;
    cleanup?: string;
}
/**
 * Import statement
 */
export interface Import {
    module: string;
    items?: string[];
    default?: string;
    type?: boolean;
}
/**
 * API route template context
 */
export interface ApiTemplateContext extends TemplateContext {
    routeName: string;
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    path: string;
    middleware?: string[];
    authentication?: boolean;
    requestBody?: SchemaField[];
    responseBody?: SchemaField[];
    validation?: boolean;
    errorHandling?: boolean;
    description?: string;
}
/**
 * Schema field definition
 */
export interface SchemaField {
    name: string;
    type: string;
    required?: boolean;
    description?: string;
    validation?: string[];
}
/**
 * Database model template context
 */
export interface DatabaseTemplateContext extends TemplateContext {
    modelName: string;
    fields: PrismaField[];
    relations?: PrismaRelation[];
    indexes?: PrismaIndex[];
    unique?: string[][];
    timestamps?: boolean;
}
/**
 * Prisma field definition
 */
export interface PrismaField {
    name: string;
    type: string;
    required?: boolean;
    unique?: boolean;
    default?: string;
    updatedAt?: boolean;
    attributes?: string[];
}
/**
 * Prisma relation definition
 */
export interface PrismaRelation {
    field: string;
    model: string;
    type: 'one-to-one' | 'one-to-many' | 'many-to-many';
    references?: string;
    onDelete?: 'CASCADE' | 'SET_NULL' | 'RESTRICT';
}
/**
 * Prisma index definition
 */
export interface PrismaIndex {
    fields: string[];
    type?: 'unique' | 'normal' | 'fulltext';
    name?: string;
}
/**
 * Config file template context
 */
export interface ConfigTemplateContext extends TemplateContext {
    projectName: string;
    version?: string;
    description?: string;
    author?: string;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    scripts?: Record<string, string>;
    config?: Record<string, unknown>;
}
/**
 * Project template context
 */
export interface ProjectTemplateContext extends TemplateContext {
    projectName: string;
    projectType: 'fullstack' | 'frontend' | 'backend' | 'api';
    features: string[];
    framework?: string;
    styling?: string;
    database?: string;
    authentication?: boolean;
}
/**
 * Template list response
 */
export interface TemplateListResponse {
    templates: TemplateMetadata[];
    total: number;
    categories: Record<TemplateCategory, number>;
}
/**
 * Template validation result
 */
export interface TemplateValidationResult {
    valid: boolean;
    errors: TemplateError[];
    warnings: TemplateWarning[];
    missingVariables: string[];
    unusedVariables: string[];
}
//# sourceMappingURL=template.types.d.ts.map