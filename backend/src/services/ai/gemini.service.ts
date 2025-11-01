/**
 * Gemini AI Service
 * Implementation of AI service using Google's Gemini API
 */

import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { BaseAIService } from './base.service';
import {
  AIRequest,
  AIResponse,
  GenerationRequest,
  GeneratedCode,
  ConversationContext,
  AIProvider,
} from '../../types/ai.types';
import { ResponseParser } from './response.parser';
import { PromptTemplates } from './prompts';
import { ValidationEngine } from '../validation';

export class GeminiService extends BaseAIService {
  protected provider = AIProvider.GEMINI;
  protected apiKey: string;
  protected model: string;
  private genAI: GoogleGenerativeAI;
  private generativeModel: GenerativeModel;
  private responseParser: ResponseParser;
  private promptTemplates: PromptTemplates;
  private validationEngine: ValidationEngine;

  constructor(apiKey: string, model: string = 'gemini-pro') {
    super();
    this.apiKey = apiKey;
    this.model = model;
    this.genAI = new GoogleGenerativeAI(apiKey);
    this.generativeModel = this.genAI.getGenerativeModel({ model: this.model });
    this.responseParser = new ResponseParser();
    this.promptTemplates = new PromptTemplates();
    this.validationEngine = new ValidationEngine();
  }

  /**
   * Generate a response from Gemini
   */
  async generate(request: AIRequest): Promise<AIResponse> {
    try {
      const prompt = this.sanitizePrompt(request.prompt);
      
      // Build full prompt with context if provided
      let fullPrompt = prompt;
      if (request.context) {
        const contextString = this.buildContextString(request.context);
        if (contextString) {
          fullPrompt = `${contextString}\n\nUser: ${prompt}`;
        }
      }

      // Generate content
      const result = await this.generativeModel.generateContent(fullPrompt);
      const response = await result.response;
      const text = response.text();

      // Get usage metadata if available
      const usage = response.usageMetadata
        ? {
            promptTokens: response.usageMetadata.promptTokenCount || 0,
            completionTokens: response.usageMetadata.candidatesTokenCount || 0,
            totalTokens: response.usageMetadata.totalTokenCount || 0,
          }
        : undefined;

      return {
        content: text,
        provider: this.provider,
        model: this.model,
        usage,
        metadata: {
          finishReason: response.candidates?.[0]?.finishReason,
          safetyRatings: response.candidates?.[0]?.safetyRatings,
        },
      };
    } catch (error) {
      console.error('Gemini generation error:', error);
      throw new Error(`Failed to generate response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate code based on a structured request
   */
  async generateCode(request: GenerationRequest): Promise<GeneratedCode> {
    try {
      // Get the appropriate prompt template
      const template = this.promptTemplates.getTemplate(request.type);
      const prompt = this.promptTemplates.fillTemplate(template, {
        description: request.description,
        context: JSON.stringify(request.context || {}, null, 2),
      });

      // Generate the code
      const aiResponse = await this.generate({ prompt });

      // Parse the response to extract code
      const parsedCode = this.responseParser.parseCodeResponse(aiResponse.content);

      // Validate the generated code
      const validations = await this.validationEngine.validateFiles(parsedCode.files, {
        checkSyntax: true,
        checkDependencies: true,
        autoFix: false,
      });

      const validationSummary = this.validationEngine.getValidationSummary(validations);

      // Add validation results to the generated code
      parsedCode.validation = {
        summary: validationSummary,
        fileValidations: validations,
      };

      return parsedCode;
    } catch (error) {
      console.error('Code generation error:', error);
      throw new Error(`Failed to generate code: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Chat with Gemini in a conversational manner
   */
  async chat(message: string, context?: ConversationContext): Promise<AIResponse> {
    try {
      const chatPrompt = `You are MinimeAI, an expert full-stack developer assistant that generates production-ready code.
You specialize in React, TypeScript, Node.js, Express, PostgreSQL, and modern web development.

${context ? this.buildContextString(context) : ''}

User: ${message}

Please provide a helpful, concise response. If generating code, use proper formatting with code blocks.`;

      return await this.generate({ prompt: chatPrompt, context });
    } catch (error) {
      console.error('Chat error:', error);
      throw new Error(`Chat failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Test the Gemini API connection
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await this.generate({
        prompt: 'Say "Hello" if you can hear me.',
      });
      return this.validateResponse(response);
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }
}
