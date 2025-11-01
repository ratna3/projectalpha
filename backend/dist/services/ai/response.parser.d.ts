/**
 * Response Parser
 * Parses AI responses to extract structured code and metadata
 */
import { GeneratedCode } from '../../types/ai.types';
export declare class ResponseParser {
    /**
     * Parse a code generation response
     */
    parseCodeResponse(response: string): GeneratedCode;
    /**
     * Extract JSON from response (handles markdown code blocks)
     */
    private extractJSON;
    /**
     * Parse code blocks from markdown
     */
    private parseCodeBlocks;
    /**
     * Extract dependencies from response text
     */
    private extractDependencies;
    /**
     * Extract step-by-step instructions
     */
    private extractInstructions;
    /**
     * Extract explanation from response
     */
    private extractExplanation;
    /**
     * Get file extension from language
     */
    private getFileExtension;
    /**
     * Validate generated code structure
     */
    private validateGeneratedCode;
    /**
     * Extract code from a specific language block
     */
    extractCodeBlock(response: string, language: string): string | null;
    /**
     * Check if response contains code
     */
    containsCode(response: string): boolean;
}
//# sourceMappingURL=response.parser.d.ts.map