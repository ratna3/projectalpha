/**
 * Phase 5.3: Docker Export Service
 * 
 * Generates Dockerfiles, docker-compose configurations, and build scripts
 */

import { prisma } from '../../config/database';
import {
  DockerExportRequest,
  DockerExportResult,
  DockerfileConfig,
  DockerComposeConfig,
  Framework,
} from '../../types/deployment.types';

export class DockerExportService {
  /**
   * Generate Docker configuration for project
   */
  async generateDockerConfig(
    request: DockerExportRequest
  ): Promise<DockerExportResult> {
    const config = this.getDockerfileConfig(
      request.framework,
      request.nodeVersion || '18'
    );

    const dockerfile = this.generateDockerfile(config);
    const dockerignore = this.generateDockerignore();
    const dockerCompose = request.includeCompose
      ? this.generateDockerCompose(request.framework, config)
      : undefined;
    const buildScript = this.generateBuildScript(request.framework);
    const readme = this.generateReadme(request.framework, config);

    // Store Docker config in database
    await prisma.deploymentConfig.upsert({
      where: { projectId: request.projectId },
      create: {
        projectId: request.projectId,
        provider: 'docker',
        framework: request.framework,
        buildCommand: config.buildCommand || 'npm run build',
        outputDir: 'dist',
        installCommand: config.installCommand,
        nodeVersion: config.nodeVersion,
      },
      update: {
        framework: request.framework,
        buildCommand: config.buildCommand || 'npm run build',
        nodeVersion: config.nodeVersion,
      },
    });

    return {
      dockerfile,
      dockerignore,
      dockerCompose,
      buildScript,
      readme,
    };
  }

  /**
   * Generate Dockerfile based on framework
   */
  private generateDockerfile(config: DockerfileConfig): string {
    const lines: string[] = [];

    // Multi-stage build for production
    lines.push(`# Build stage`);
    lines.push(`FROM ${config.baseImage} AS builder`);
    lines.push(``);
    lines.push(`WORKDIR ${config.workDir}`);
    lines.push(``);
    
    // Copy package files
    lines.push(`# Copy package files`);
    lines.push(`COPY package*.json ./`);
    lines.push(``);
    
    // Install dependencies
    lines.push(`# Install dependencies`);
    lines.push(`RUN ${config.installCommand}`);
    lines.push(``);
    
    // Copy source code
    lines.push(`# Copy source code`);
    lines.push(`COPY . .`);
    lines.push(``);
    
    // Build application (if build command exists)
    if (config.buildCommand) {
      lines.push(`# Build application`);
      lines.push(`RUN ${config.buildCommand}`);
      lines.push(``);
    }

    // Production stage
    lines.push(`# Production stage`);
    lines.push(`FROM ${config.baseImage}`);
    lines.push(``);
    lines.push(`WORKDIR ${config.workDir}`);
    lines.push(``);
    
    // Copy from builder
    if (config.buildCommand) {
      lines.push(`# Copy built application`);
      lines.push(`COPY --from=builder ${config.workDir}/dist ./dist`);
      lines.push(`COPY --from=builder ${config.workDir}/node_modules ./node_modules`);
      lines.push(`COPY --from=builder ${config.workDir}/package*.json ./`);
    } else {
      lines.push(`# Copy application`);
      lines.push(`COPY --from=builder ${config.workDir} .`);
    }
    lines.push(``);
    
    // Environment variables
    if (config.envVars && Object.keys(config.envVars).length > 0) {
      lines.push(`# Environment variables`);
      Object.entries(config.envVars).forEach(([key, value]) => {
        lines.push(`ENV ${key}=${value}`);
      });
      lines.push(``);
    }
    
    // Expose port
    lines.push(`# Expose port`);
    lines.push(`EXPOSE ${config.exposedPort}`);
    lines.push(``);
    
    // Health check
    lines.push(`# Health check`);
    lines.push(`HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \\`);
    lines.push(`  CMD node -e "require('http').get('http://localhost:${config.exposedPort}/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"`);
    lines.push(``);
    
    // Start command
    lines.push(`# Start application`);
    lines.push(`CMD ${config.startCommand}`);

    return lines.join('\n');
  }

  /**
   * Generate .dockerignore file
   */
  private generateDockerignore(): string {
    return `# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Testing
coverage/
.nyc_output/

# Build outputs
dist/
build/
.next/
.nuxt/
out/

# Environment files
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Git
.git/
.gitignore

# Docker
Dockerfile
.dockerignore
docker-compose*.yml

# Documentation
README.md
docs/

# CI/CD
.github/
.gitlab-ci.yml

# Logs
*.log
logs/

# Temporary files
tmp/
temp/
`;
  }

  /**
   * Generate docker-compose.yml
   */
  private generateDockerCompose(
    framework: Framework,
    config: DockerfileConfig
  ): string {
    const composeConfig: DockerComposeConfig = {
      version: '3.8',
      services: {
        app: {
          build: {
            context: '.',
            dockerfile: 'Dockerfile',
          },
          ports: [`${config.exposedPort}:${config.exposedPort}`],
          environment: {
            NODE_ENV: 'production',
            PORT: config.exposedPort.toString(),
          },
          restart: 'unless-stopped',
        },
      },
    };

    // Add database service if backend framework
    if (['express', 'nestjs'].includes(framework)) {
      composeConfig.services.db = {
        image: 'postgres:15-alpine',
        environment: {
          POSTGRES_DB: 'appdb',
          POSTGRES_USER: 'appuser',
          POSTGRES_PASSWORD: 'changeme',
        },
        volumes: ['postgres_data:/var/lib/postgresql/data'],
        restart: 'unless-stopped',
      };

      composeConfig.services.app.depends_on = ['db'];
      composeConfig.services.app.environment = {
        ...composeConfig.services.app.environment,
        DATABASE_URL: 'postgresql://appuser:changeme@db:5432/appdb',
      };

      // Add Redis for caching
      composeConfig.services.redis = {
        image: 'redis:7-alpine',
        restart: 'unless-stopped',
      };

      composeConfig.services.app.depends_on?.push('redis');
      composeConfig.services.app.environment.REDIS_URL = 'redis://redis:6379';

      // Add volumes
      composeConfig.volumes = {
        postgres_data: {},
      };

      // Add networks
      composeConfig.networks = {
        app_network: {},
      };

      // Add all services to network
      Object.keys(composeConfig.services).forEach(service => {
        composeConfig.services[service].networks = ['app_network'];
      });
    }

    return this.yamlStringify(composeConfig);
  }

  /**
   * Generate build script
   */
  private generateBuildScript(framework: Framework): string {
    const lines: string[] = [];
    
    lines.push(`#!/bin/bash`);
    lines.push(`# Docker Build Script`);
    lines.push(`# Generated by MinimeAI`);
    lines.push(``);
    lines.push(`set -e`);
    lines.push(``);
    
    // Variables
    lines.push(`# Configuration`);
    lines.push('IMAGE_NAME="${1:-myapp}"');
    lines.push('IMAGE_TAG="${2:-latest}"');
    lines.push('PLATFORM="${3:-linux/amd64}"');
    lines.push(``);
    
    lines.push(`echo "Building Docker image..."`);
    lines.push(`echo "Name: $IMAGE_NAME"`);
    lines.push(`echo "Tag: $IMAGE_TAG"`);
    lines.push(`echo "Platform: $PLATFORM"`);
    lines.push(``);
    
    // Build command
    lines.push(`# Build image`);
    lines.push(`docker build \\`);
    lines.push(`  --platform $PLATFORM \\`);
    lines.push(`  --tag $IMAGE_NAME:$IMAGE_TAG \\`);
    lines.push(`  --tag $IMAGE_NAME:latest \\`);
    lines.push(`  .`);
    lines.push(``);
    
    lines.push(`echo "Build complete!"`);
    lines.push(`echo "Image: $IMAGE_NAME:$IMAGE_TAG"`);
    lines.push(``);
    
    // Run instructions
    lines.push(`# To run the container:`);
    lines.push(`# docker run -p 3000:3000 $IMAGE_NAME:$IMAGE_TAG`);
    lines.push(``);
    
    // Compose instructions
    if (['express', 'nestjs'].includes(framework)) {
      lines.push(`# To run with docker-compose:`);
      lines.push(`# docker-compose up -d`);
    }

    return lines.join('\n');
  }

  /**
   * Generate README for Docker deployment
   */
  private generateReadme(framework: Framework, config: DockerfileConfig): string {
    const lines: string[] = [];
    
    lines.push(`# Docker Deployment Guide`);
    lines.push(``);
    lines.push(`This project includes Docker configuration for easy deployment.`);
    lines.push(``);
    
    lines.push(`## Prerequisites`);
    lines.push(``);
    lines.push(`- Docker installed (https://docs.docker.com/get-docker/)`);
    lines.push(`- Docker Compose installed (for full-stack deployment)`);
    lines.push(``);
    
    lines.push(`## Quick Start`);
    lines.push(``);
    lines.push(`### Build Docker Image`);
    lines.push(``);
    lines.push(`\`\`\`bash`);
    lines.push(`docker build -t myapp:latest .`);
    lines.push(`\`\`\``);
    lines.push(``);
    
    lines.push(`### Run Container`);
    lines.push(``);
    lines.push(`\`\`\`bash`);
    lines.push(`docker run -p ${config.exposedPort}:${config.exposedPort} myapp:latest`);
    lines.push(`\`\`\``);
    lines.push(``);
    
    lines.push(`Your application will be available at: http://localhost:${config.exposedPort}`);
    lines.push(``);
    
    if (['express', 'nestjs'].includes(framework)) {
      lines.push(`## Full Stack Deployment (with Database)`);
      lines.push(``);
      lines.push(`\`\`\`bash`);
      lines.push(`# Start all services`);
      lines.push(`docker-compose up -d`);
      lines.push(``);
      lines.push(`# View logs`);
      lines.push(`docker-compose logs -f`);
      lines.push(``);
      lines.push(`# Stop all services`);
      lines.push(`docker-compose down`);
      lines.push(`\`\`\``);
      lines.push(``);
    }
    
    lines.push(`## Build Script`);
    lines.push(``);
    lines.push(`A build script is provided for convenience:`);
    lines.push(``);
    lines.push(`\`\`\`bash`);
    lines.push(`chmod +x build.sh`);
    lines.push(`./build.sh myapp v1.0.0`);
    lines.push(`\`\`\``);
    lines.push(``);
    
    lines.push(`## Environment Variables`);
    lines.push(``);
    lines.push(`Create a \`.env\` file with the following variables:`);
    lines.push(``);
    lines.push(`\`\`\``);
    lines.push(`NODE_ENV=production`);
    lines.push(`PORT=${config.exposedPort}`);
    if (['express', 'nestjs'].includes(framework)) {
      lines.push(`DATABASE_URL=postgresql://user:password@localhost:5432/dbname`);
      lines.push(`REDIS_URL=redis://localhost:6379`);
    }
    lines.push(`\`\`\``);
    lines.push(``);
    
    lines.push(`## Production Deployment`);
    lines.push(``);
    lines.push(`### Deploy to Registry`);
    lines.push(``);
    lines.push(`\`\`\`bash`);
    lines.push(`# Tag for registry`);
    lines.push(`docker tag myapp:latest registry.example.com/myapp:latest`);
    lines.push(``);
    lines.push(`# Push to registry`);
    lines.push(`docker push registry.example.com/myapp:latest`);
    lines.push(`\`\`\``);
    lines.push(``);
    
    lines.push(`### Health Check`);
    lines.push(``);
    lines.push(`The container includes a health check endpoint:`);
    lines.push(``);
    lines.push(`\`\`\`bash`);
    lines.push(`curl http://localhost:${config.exposedPort}/health`);
    lines.push(`\`\`\``);
    lines.push(``);
    
    lines.push(`## Troubleshooting`);
    lines.push(``);
    lines.push(`### View Container Logs`);
    lines.push(``);
    lines.push(`\`\`\`bash`);
    lines.push(`docker logs <container-id>`);
    lines.push(`\`\`\``);
    lines.push(``);
    lines.push(`### Enter Container Shell`);
    lines.push(``);
    lines.push(`\`\`\`bash`);
    lines.push(`docker exec -it <container-id> /bin/sh`);
    lines.push(`\`\`\``);
    lines.push(``);
    
    lines.push(`## Generated by MinimeAI`);
    lines.push(``);
    lines.push(`This Docker configuration was automatically generated.`);
    lines.push(`Customize as needed for your specific requirements.`);

    return lines.join('\n');
  }

  /**
   * Get Dockerfile configuration based on framework
   */
  private getDockerfileConfig(
    framework: Framework,
    nodeVersion: string
  ): DockerfileConfig {
    const configs: Record<Framework, Partial<DockerfileConfig>> = {
      nextjs: {
        buildCommand: 'npm run build',
        startCommand: '["npm", "start"]',
        exposedPort: 3000,
      },
      vite: {
        buildCommand: 'npm run build',
        startCommand: '["npx", "serve", "-s", "dist", "-l", "3000"]',
        exposedPort: 3000,
      },
      react: {
        buildCommand: 'npm run build',
        startCommand: '["npx", "serve", "-s", "dist", "-l", "3000"]',
        exposedPort: 3000,
      },
      express: {
        buildCommand: 'npm run build',
        startCommand: '["node", "dist/index.js"]',
        exposedPort: 3000,
      },
      nestjs: {
        buildCommand: 'npm run build',
        startCommand: '["node", "dist/main"]',
        exposedPort: 3000,
      },
      static: {
        buildCommand: undefined,
        startCommand: '["npx", "serve", "-s", ".", "-l", "3000"]',
        exposedPort: 3000,
      },
    };

    const frameworkConfig = configs[framework] || configs.static;

    return {
      baseImage: `node:${nodeVersion}-alpine`,
      workDir: '/app',
      nodeVersion,
      installCommand: 'npm ci --only=production',
      buildCommand: frameworkConfig.buildCommand,
      startCommand: frameworkConfig.startCommand!,
      exposedPort: frameworkConfig.exposedPort!,
    };
  }

  /**
   * Simple YAML stringifier
   */
  private yamlStringify(obj: Record<string, unknown>, indent = 0): string {
    const spaces = '  '.repeat(indent);
    let result = '';

    for (const [key, value] of Object.entries(obj)) {
      if (value === null || value === undefined) {
        continue;
      }

      if (Array.isArray(value)) {
        result += `${spaces}${key}:\n`;
        value.forEach(item => {
          if (typeof item === 'object') {
            result += `${spaces}- \n${this.yamlStringify(item, indent + 1)}`;
          } else {
            result += `${spaces}- ${item}\n`;
          }
        });
      } else if (typeof value === 'object') {
        result += `${spaces}${key}:\n`;
        result += this.yamlStringify(value as Record<string, unknown>, indent + 1);
      } else {
        result += `${spaces}${key}: ${value}\n`;
      }
    }

    return result;
  }
}
