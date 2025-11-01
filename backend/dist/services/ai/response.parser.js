"use strict";
/**
 * Response Parser
 * Parses AI responses to extract structured code and metadata
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResponseParser = void 0;
class ResponseParser {
    /**
     * Parse a code generation response
     */
    parseCodeResponse(response) {
        try {
            // Try to parse as JSON first
            const jsonMatch = this.extractJSON(response);
            if (jsonMatch) {
                return this.validateGeneratedCode(jsonMatch);
            }
            // Fallback: Parse code blocks manually
            return this.parseCodeBlocks(response);
        }
        catch (error) {
            console.error('Response parsing error:', error);
            throw new Error(`Failed to parse response: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    /**
     * Extract JSON from response (handles markdown code blocks)
     */
    extractJSON(response) {
        try {
            // Try direct JSON parse
            const parsed = JSON.parse(response);
            return parsed;
        }
        catch {
            // Try to extract JSON from markdown code block
            const jsonBlockRegex = /```json\s*\n([\s\S]*?)\n```/;
            const match = response.match(jsonBlockRegex);
            if (match && match[1]) {
                try {
                    const parsed = JSON.parse(match[1]);
                    return parsed;
                }
                catch {
                    return null;
                }
            }
            // Try to find JSON object in text
            const jsonObjectRegex = /\{[\s\S]*"files"[\s\S]*\}/;
            const objectMatch = response.match(jsonObjectRegex);
            if (objectMatch) {
                try {
                    const parsed = JSON.parse(objectMatch[0]);
                    return parsed;
                }
                catch {
                    return null;
                }
            }
            return null;
        }
    }
    /**
     * Parse code blocks from markdown
     */
    parseCodeBlocks(response) {
        const files = [];
        const codeBlockRegex = /```(\w+)?\s*\n([\s\S]*?)\n```/g;
        let match;
        let blockIndex = 0;
        while ((match = codeBlockRegex.exec(response)) !== null) {
            const language = match[1] || 'plaintext';
            const content = match[2];
            // Try to extract filename from preceding text
            const precedingText = response.substring(0, match.index);
            const filenameMatch = precedingText.match(/(?:file|path|name):\s*`?([^\s`\n]+)`?/i);
            const filename = filenameMatch ? filenameMatch[1] : `generated-${blockIndex}.${this.getFileExtension(language)}`;
            files.push({
                path: filename,
                content: content.trim(),
                language,
                description: `Generated code block ${blockIndex + 1}`,
            });
            blockIndex++;
        }
        // Extract dependencies if mentioned
        const dependencies = this.extractDependencies(response);
        // Extract instructions if mentioned
        const instructions = this.extractInstructions(response);
        return {
            files,
            dependencies,
            instructions,
            explanation: this.extractExplanation(response),
        };
    }
    /**
     * Extract dependencies from response text
     */
    extractDependencies(response) {
        const dependencies = {};
        // Look for npm install commands
        const npmRegex = /npm install\s+([@\w\s-]+)/gi;
        const npmMatches = response.matchAll(npmRegex);
        const npmPackages = [];
        for (const match of npmMatches) {
            const packages = match[1].split(/\s+/).filter((pkg) => pkg.trim());
            npmPackages.push(...packages);
        }
        if (npmPackages.length > 0) {
            dependencies.npm = [...new Set(npmPackages)]; // Remove duplicates
        }
        // Separate types packages
        if (dependencies.npm) {
            dependencies.types = dependencies.npm.filter((pkg) => pkg.startsWith('@types/'));
            dependencies.npm = dependencies.npm.filter((pkg) => !pkg.startsWith('@types/'));
        }
        return Object.keys(dependencies).length > 0 ? dependencies : undefined;
    }
    /**
     * Extract step-by-step instructions
     */
    extractInstructions(response) {
        const instructions = [];
        // Look for numbered steps
        const stepRegex = /(?:^|\n)\s*(\d+)\.\s+(.+?)(?=\n\s*\d+\.|$)/g;
        let match;
        while ((match = stepRegex.exec(response)) !== null) {
            instructions.push(match[2].trim());
        }
        // Look for bullet points
        if (instructions.length === 0) {
            const bulletRegex = /(?:^|\n)\s*[-*]\s+(.+?)(?=\n\s*[-*]|$)/g;
            while ((match = bulletRegex.exec(response)) !== null) {
                if (match[1].trim().length > 0) {
                    instructions.push(match[1].trim());
                }
            }
        }
        return instructions.length > 0 ? instructions : undefined;
    }
    /**
     * Extract explanation from response
     */
    extractExplanation(response) {
        // Remove code blocks
        const withoutCode = response.replace(/```[\s\S]*?```/g, '');
        // Get first substantial paragraph
        const paragraphs = withoutCode.split('\n\n').filter((p) => p.trim().length > 50);
        return paragraphs.length > 0 ? paragraphs[0].trim() : undefined;
    }
    /**
     * Get file extension from language
     */
    getFileExtension(language) {
        const extensionMap = {
            typescript: 'ts',
            tsx: 'tsx',
            javascript: 'js',
            jsx: 'jsx',
            css: 'css',
            html: 'html',
            json: 'json',
            prisma: 'prisma',
            markdown: 'md',
            sql: 'sql',
            python: 'py',
            java: 'java',
            go: 'go',
            rust: 'rs',
        };
        return extensionMap[language.toLowerCase()] || 'txt';
    }
    /**
     * Validate generated code structure
     */
    validateGeneratedCode(code) {
        if (!code.files || !Array.isArray(code.files)) {
            throw new Error('Invalid code structure: missing files array');
        }
        // Validate each file
        code.files.forEach((file, index) => {
            if (!file.path || !file.content) {
                throw new Error(`Invalid file at index ${index}: missing path or content`);
            }
            if (!file.language) {
                file.language = 'plaintext';
            }
        });
        return code;
    }
    /**
     * Extract code from a specific language block
     */
    extractCodeBlock(response, language) {
        const regex = new RegExp(`\`\`\`${language}\\s*\\n([\\s\\S]*?)\\n\`\`\``, 'i');
        const match = response.match(regex);
        return match ? match[1].trim() : null;
    }
    /**
     * Check if response contains code
     */
    containsCode(response) {
        return /```[\s\S]*?```/.test(response);
    }
}
exports.ResponseParser = ResponseParser;
//# sourceMappingURL=response.parser.js.map