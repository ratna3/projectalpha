import Docker from 'dockerode';
import { AppError } from '../../middleware/errorHandler';
import * as fs from 'fs/promises';
import * as path from 'path';
import { randomUUID } from 'crypto';

const docker = new Docker();

export interface ExecutionOptions {
  code: string;
  language: 'javascript' | 'typescript' | 'python' | 'html';
  timeout?: number; // in milliseconds
  memoryLimit?: number; // in MB
  cpuLimit?: number; // CPU shares
  dependencies?: string[]; // npm packages or pip packages
}

export interface ExecutionResult {
  success: boolean;
  output: string;
  error?: string;
  executionTime: number;
  memoryUsage?: number;
  exitCode?: number;
}

export interface ContainerInfo {
  id: string;
  status: 'created' | 'running' | 'stopped' | 'error';
  language: string;
  createdAt: Date;
}

class CodeExecutionService {
  private containers: Map<string, Docker.Container> = new Map();
  private readonly DEFAULT_TIMEOUT = 30000; // 30 seconds
  private readonly DEFAULT_MEMORY_LIMIT = 256; // 256 MB
  private readonly DEFAULT_CPU_LIMIT = 1024; // CPU shares
  private readonly TEMP_DIR = '/tmp/code-execution';

  constructor() {
    this.ensureTempDirectory();
  }

  /**
   * Ensure temp directory exists
   */
  private async ensureTempDirectory() {
    try {
      await fs.mkdir(this.TEMP_DIR, { recursive: true });
    } catch (error) {
      console.error('Failed to create temp directory:', error);
    }
  }

  /**
   * Execute code in a sandboxed Docker container
   */
  async executeCode(options: ExecutionOptions): Promise<ExecutionResult> {
    const startTime = Date.now();
    const executionId = randomUUID();
    const timeout = options.timeout || this.DEFAULT_TIMEOUT;
    const memoryLimit = options.memoryLimit || this.DEFAULT_MEMORY_LIMIT;
    const cpuLimit = options.cpuLimit || this.DEFAULT_CPU_LIMIT;

    let container: Docker.Container | null = null;
    let tempDir: string | null = null;

    try {
      // Create temporary directory for this execution
      tempDir = path.join(this.TEMP_DIR, executionId);
      await fs.mkdir(tempDir, { recursive: true });

      // Write code to file
      const { fileName, content } = this.prepareCodeFile(options.code, options.language);
      const filePath = path.join(tempDir, fileName);
      await fs.writeFile(filePath, content, 'utf-8');

      // Get Docker image for language
      const image = this.getDockerImage(options.language);

      // Ensure image exists
      await this.ensureImage(image);

      // Create container configuration
      const containerConfig: Docker.ContainerCreateOptions = {
        Image: image,
        Cmd: this.getExecutionCommand(options.language, fileName),
        HostConfig: {
          Memory: memoryLimit * 1024 * 1024, // Convert MB to bytes
          MemorySwap: memoryLimit * 1024 * 1024, // No swap
          CpuShares: cpuLimit,
          NetworkMode: 'none', // No network access
          ReadonlyRootfs: false, // Need writable for temp files
          AutoRemove: true, // Auto cleanup
          Binds: [`${tempDir}:/workspace:ro`], // Mount as read-only
        },
        WorkingDir: '/workspace',
        AttachStdout: true,
        AttachStderr: true,
        Tty: false,
      };

      // Create and start container
      container = await docker.createContainer(containerConfig);
      this.containers.set(executionId, container);

      await container.start();

      // Set up timeout
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Execution timeout after ${timeout}ms`));
        }, timeout);
      });

      // Wait for container to finish or timeout
      const result = await Promise.race([
        this.waitForContainer(container),
        timeoutPromise,
      ]);

      const executionTime = Date.now() - startTime;

      // Get container logs
      const logs = await this.getContainerLogs(container);

      // Get container stats
      const stats = await this.getContainerStats(container);

      // Clean up
      await this.cleanupContainer(container, executionId);
      if (tempDir) {
        await this.cleanupTempDirectory(tempDir);
      }

      return {
        success: result.exitCode === 0,
        output: logs.stdout,
        error: result.exitCode !== 0 ? logs.stderr : undefined,
        executionTime,
        memoryUsage: stats.memoryUsage,
        exitCode: result.exitCode,
      };
    } catch (error: any) {
      // Cleanup on error
      if (container) {
        try {
          await container.stop({ t: 1 });
          await container.remove({ force: true });
        } catch (cleanupError) {
          console.error('Cleanup error:', cleanupError);
        }
      }
      if (tempDir) {
        await this.cleanupTempDirectory(tempDir);
      }

      this.containers.delete(executionId);

      const executionTime = Date.now() - startTime;

      return {
        success: false,
        output: '',
        error: error.message || 'Execution failed',
        executionTime,
        exitCode: -1,
      };
    }
  }

  /**
   * Prepare code file based on language
   */
  private prepareCodeFile(code: string, language: string): { fileName: string; content: string } {
    switch (language) {
      case 'javascript':
        return {
          fileName: 'index.js',
          content: code,
        };
      case 'typescript':
        return {
          fileName: 'index.ts',
          content: code,
        };
      case 'python':
        return {
          fileName: 'main.py',
          content: code,
        };
      case 'html':
        return {
          fileName: 'index.html',
          content: code,
        };
      default:
        throw new AppError(`Unsupported language: ${language}`, 400);
    }
  }

  /**
   * Get Docker image for language
   */
  private getDockerImage(language: string): string {
    const images: Record<string, string> = {
      javascript: 'node:18-alpine',
      typescript: 'node:18-alpine',
      python: 'python:3.11-alpine',
      html: 'nginx:alpine',
    };

    return images[language] || 'node:18-alpine';
  }

  /**
   * Get execution command for language
   */
  private getExecutionCommand(language: string, fileName: string): string[] {
    switch (language) {
      case 'javascript':
        return ['node', fileName];
      case 'typescript':
        return ['sh', '-c', `npm install -g tsx && tsx ${fileName}`];
      case 'python':
        return ['python', fileName];
      case 'html':
        return ['cat', fileName]; // Just output the HTML
      default:
        return ['node', fileName];
    }
  }

  /**
   * Ensure Docker image exists locally
   */
  private async ensureImage(image: string): Promise<void> {
    try {
      await docker.getImage(image).inspect();
    } catch (error) {
      // Image doesn't exist, pull it
      console.log(`Pulling image: ${image}`);
      await new Promise((resolve, reject) => {
        docker.pull(image, (err: any, stream: any) => {
          if (err) {
            reject(err);
            return;
          }

          docker.modem.followProgress(stream, (err: any, output: any) => {
            if (err) {
              reject(err);
            } else {
              resolve(output);
            }
          });
        });
      });
    }
  }

  /**
   * Wait for container to finish execution
   */
  private async waitForContainer(container: Docker.Container): Promise<{ exitCode: number }> {
    const result = await container.wait();
    return { exitCode: result.StatusCode };
  }

  /**
   * Get container logs (stdout and stderr)
   */
  private async getContainerLogs(container: Docker.Container): Promise<{ stdout: string; stderr: string }> {
    try {
      const logs = await container.logs({
        stdout: true,
        stderr: true,
        follow: false,
      });

      // Docker logs come as a buffer with headers
      const logString = logs.toString('utf-8');
      
      // Simple parsing (stdout and stderr are mixed in Docker logs)
      return {
        stdout: logString,
        stderr: '',
      };
    } catch (error) {
      return {
        stdout: '',
        stderr: 'Failed to retrieve logs',
      };
    }
  }

  /**
   * Get container resource statistics
   */
  private async getContainerStats(container: Docker.Container): Promise<{ memoryUsage: number }> {
    try {
      const stats = await container.stats({ stream: false });
      const memoryUsage = stats.memory_stats?.usage
        ? Math.round(stats.memory_stats.usage / 1024 / 1024) // Convert to MB
        : 0;

      return { memoryUsage };
    } catch (error) {
      return { memoryUsage: 0 };
    }
  }

  /**
   * Cleanup container
   */
  private async cleanupContainer(container: Docker.Container, executionId: string): Promise<void> {
    try {
      // Container is auto-removed due to AutoRemove: true in config
      this.containers.delete(executionId);
    } catch (error) {
      console.error('Container cleanup error:', error);
    }
  }

  /**
   * Cleanup temporary directory
   */
  private async cleanupTempDirectory(dirPath: string): Promise<void> {
    try {
      await fs.rm(dirPath, { recursive: true, force: true });
    } catch (error) {
      console.error('Temp directory cleanup error:', error);
    }
  }

  /**
   * Stop a running execution
   */
  async stopExecution(executionId: string): Promise<void> {
    const container = this.containers.get(executionId);
    if (!container) {
      throw new AppError('Execution not found', 404);
    }

    try {
      await container.stop({ t: 5 }); // 5 second grace period
      await container.remove({ force: true });
      this.containers.delete(executionId);
    } catch (error: any) {
      throw new AppError(`Failed to stop execution: ${error.message}`, 500);
    }
  }

  /**
   * Get list of running executions
   */
  async getRunningExecutions(): Promise<ContainerInfo[]> {
    const containers = await docker.listContainers({
      filters: { status: ['running'] },
    });

    return containers.map((container) => ({
      id: container.Id,
      status: 'running' as const,
      language: 'javascript', // Would need to parse from labels
      createdAt: new Date(container.Created * 1000),
    }));
  }

  /**
   * Clean up all containers
   */
  async cleanupAll(): Promise<void> {
    const promises = Array.from(this.containers.entries()).map(([id, container]) =>
      this.cleanupContainer(container, id).catch(console.error)
    );

    await Promise.all(promises);
    this.containers.clear();
  }

  /**
   * Check if Docker is available
   */
  async checkDockerAvailability(): Promise<boolean> {
    try {
      await docker.ping();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get Docker system information
   */
  async getSystemInfo(): Promise<any> {
    try {
      const info = await docker.info();
      return {
        containers: info.Containers,
        containersRunning: info.ContainersRunning,
        containersPaused: info.ContainersPaused,
        containersStopped: info.ContainersStopped,
        images: info.Images,
        memoryLimit: info.MemoryLimit,
        cpus: info.NCPU,
        totalMemory: Math.round(info.MemTotal / 1024 / 1024 / 1024), // GB
      };
    } catch (error: any) {
      throw new AppError(`Failed to get Docker info: ${error.message}`, 500);
    }
  }
}

export const codeExecutionService = new CodeExecutionService();
