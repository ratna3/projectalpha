import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export interface SeedDataInput {
  name: string;
  description?: string;
  category: string;
  data: string;
  dependencies?: string[];
  order?: number;
  createdBy?: string;
}

export interface SeedRunOptions {
  seeds?: string[]; // Specific seeds to run
  categories?: string[]; // Categories to run
  force?: boolean; // Re-run even if already seeded
}

export interface SeedResult {
  name: string;
  category: string;
  status: 'success' | 'failed' | 'skipped';
  recordsCreated?: number;
  error?: string;
  duration: number;
}

/**
 * Database Seeding Service
 * Manages seed data for development, testing, and demo purposes
 */
class SeedService {
  /**
   * Create or update seed data
   */
  async createSeedData(input: SeedDataInput) {
    const seed = await prisma.seedData.upsert({
      where: { name: input.name },
      create: {
        name: input.name,
        description: input.description,
        category: input.category,
        data: input.data,
        dependencies: input.dependencies || [],
        order: input.order || 0,
        createdBy: input.createdBy,
      },
      update: {
        description: input.description,
        category: input.category,
        data: input.data,
        dependencies: input.dependencies || [],
        order: input.order,
      },
    });

    return seed;
  }

  /**
   * Run seeds with dependency resolution
   */
  async runSeeds(options: SeedRunOptions = {}, userId?: string): Promise<SeedResult[]> {
    const results: SeedResult[] = [];
    
    try {
      // Get seeds to run
      let seeds = await this.getSeeds(options);
      
      // Resolve dependencies and sort by order
      seeds = this.resolveDependencies(seeds);
      
      // Run seeds in order
      for (const seed of seeds) {
        const startTime = Date.now();
        
        // Skip if already seeded and not forced
        if (seed.lastSeededAt && !options.force) {
          results.push({
            name: seed.name,
            category: seed.category,
            status: 'skipped',
            duration: 0,
          });
          continue;
        }
        
        try {
          const recordsCreated = await this.executeSeed(seed);
          
          // Update seed record
          await prisma.seedData.update({
            where: { id: seed.id },
            data: {
              lastSeededAt: new Date(),
              seedCount: { increment: 1 },
            },
          });
          
          const duration = Date.now() - startTime;
          
          results.push({
            name: seed.name,
            category: seed.category,
            status: 'success',
            recordsCreated,
            duration,
          });
          
          // Audit log
          await this.logAudit('seed_run', 'seed', seed.id, userId, {
            seedName: seed.name,
            category: seed.category,
            recordsCreated,
          }, 'success', duration);
        } catch (error) {
          const duration = Date.now() - startTime;
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          
          results.push({
            name: seed.name,
            category: seed.category,
            status: 'failed',
            error: errorMessage,
            duration,
          });
          
          await this.logAudit('seed_run', 'seed', seed.id, userId, {
            seedName: seed.name,
            error: errorMessage,
          }, 'failed', duration);
        }
      }
      
      return results;
    } catch (error) {
      throw new Error(`Failed to run seeds: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Execute a single seed
   */
  private async executeSeed(seed: any): Promise<number> {
    const data = JSON.parse(seed.data);
    let recordsCreated = 0;
    
    // Execute based on category
    switch (seed.category) {
      case 'users':
        recordsCreated = await this.seedUsers(data);
        break;
      case 'projects':
        recordsCreated = await this.seedProjects(data);
        break;
      case 'templates':
        recordsCreated = await this.seedTemplates(data);
        break;
      case 'demo':
        recordsCreated = await this.seedDemo(data);
        break;
      default:
        throw new Error(`Unknown seed category: ${seed.category}`);
    }
    
    return recordsCreated;
  }

  /**
   * Seed users
   */
  private async seedUsers(users: any[]): Promise<number> {
    let count = 0;
    
    for (const userData of users) {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      await prisma.user.upsert({
        where: { email: userData.email },
        create: {
          email: userData.email,
          name: userData.name,
          password: hashedPassword,
        },
        update: {
          name: userData.name,
        },
      });
      
      count++;
    }
    
    return count;
  }

  /**
   * Seed projects
   */
  private async seedProjects(projects: any[]): Promise<number> {
    let count = 0;
    
    for (const projectData of projects) {
      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email: projectData.userEmail },
      });
      
      if (!user) {
        console.warn(`User not found for project: ${projectData.name}`);
        continue;
      }
      
      const project = await prisma.project.create({
        data: {
          name: projectData.name,
          description: projectData.description,
          status: projectData.status || 'draft',
          userId: user.id,
        },
      });
      
      // Add files if provided
      if (projectData.files && Array.isArray(projectData.files)) {
        for (const fileData of projectData.files) {
          await prisma.file.create({
            data: {
              name: fileData.name,
              path: fileData.path,
              content: fileData.content,
              language: fileData.language,
              projectId: project.id,
            },
          });
        }
      }
      
      count++;
    }
    
    return count;
  }

  /**
   * Seed templates
   */
  private async seedTemplates(templates: any[]): Promise<number> {
    let count = 0;
    
    for (const templateData of templates) {
      await prisma.projectTemplate.upsert({
        where: { id: templateData.id || `template_${count}` },
        create: {
          name: templateData.name,
          description: templateData.description,
          category: templateData.category,
          thumbnail: templateData.thumbnail,
          tags: templateData.tags || [],
          files: JSON.stringify(templateData.files || []),
          metadata: templateData.metadata,
          isPublic: templateData.isPublic !== false,
          createdBy: templateData.createdBy,
        },
        update: {
          name: templateData.name,
          description: templateData.description,
          category: templateData.category,
          tags: templateData.tags || [],
          files: JSON.stringify(templateData.files || []),
          metadata: templateData.metadata,
        },
      });
      
      count++;
    }
    
    return count;
  }

  /**
   * Seed demo data (combination of users, projects, templates)
   */
  private async seedDemo(data: any): Promise<number> {
    let totalRecords = 0;
    
    if (data.users) {
      totalRecords += await this.seedUsers(data.users);
    }
    
    if (data.projects) {
      totalRecords += await this.seedProjects(data.projects);
    }
    
    if (data.templates) {
      totalRecords += await this.seedTemplates(data.templates);
    }
    
    return totalRecords;
  }

  /**
   * Get seeds based on options
   */
  private async getSeeds(options: SeedRunOptions) {
    const where: any = { isActive: true };
    
    if (options.seeds && options.seeds.length > 0) {
      where.name = { in: options.seeds };
    }
    
    if (options.categories && options.categories.length > 0) {
      where.category = { in: options.categories };
    }
    
    return prisma.seedData.findMany({
      where,
      orderBy: { order: 'asc' },
    });
  }

  /**
   * Resolve seed dependencies and sort
   */
  private resolveDependencies(seeds: any[]): any[] {
    const seedMap = new Map(seeds.map(s => [s.name, s]));
    const resolved: any[] = [];
    const resolving = new Set<string>();
    
    const resolve = (seed: any) => {
      if (resolved.includes(seed)) return;
      if (resolving.has(seed.name)) {
        throw new Error(`Circular dependency detected: ${seed.name}`);
      }
      
      resolving.add(seed.name);
      
      for (const depName of seed.dependencies) {
        const dep = seedMap.get(depName);
        if (dep) {
          resolve(dep);
        }
      }
      
      resolving.delete(seed.name);
      resolved.push(seed);
    };
    
    for (const seed of seeds) {
      resolve(seed);
    }
    
    return resolved;
  }

  /**
   * List all seeds
   */
  async listSeeds(category?: string) {
    const where = category ? { category } : {};
    
    const seeds = await prisma.seedData.findMany({
      where,
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
    });
    
    return seeds;
  }

  /**
   * Get seed details
   */
  async getSeed(id: string) {
    const seed = await prisma.seedData.findUnique({
      where: { id },
    });
    
    if (!seed) {
      throw new Error('Seed not found');
    }
    
    return seed;
  }

  /**
   * Delete seed
   */
  async deleteSeed(id: string, userId?: string) {
    const seed = await prisma.seedData.findUnique({
      where: { id },
    });
    
    if (!seed) {
      throw new Error('Seed not found');
    }
    
    await prisma.seedData.delete({
      where: { id },
    });
    
    await this.logAudit('seed_delete', 'seed', id, userId, {
      seedName: seed.name,
    }, 'success', 0);
    
    return { message: 'Seed deleted successfully' };
  }

  /**
   * Get seeding statistics
   */
  async getStatistics() {
    const [total, byCategory] = await Promise.all([
      prisma.seedData.count(),
      prisma.seedData.groupBy({
        by: ['category'],
        _count: true,
      }),
    ]);
    
    const recentSeeds = await prisma.seedData.findMany({
      where: { lastSeededAt: { not: null } },
      orderBy: { lastSeededAt: 'desc' },
      take: 5,
      select: {
        id: true,
        name: true,
        category: true,
        lastSeededAt: true,
        seedCount: true,
      },
    });
    
    return {
      total,
      byCategory: byCategory.map(cat => ({
        category: cat.category,
        count: cat._count,
      })),
      recentSeeds,
    };
  }

  /**
   * Create default seeds
   */
  async createDefaultSeeds(userId?: string): Promise<number> {
    let count = 0;
    
    // Demo user seed
    await this.createSeedData({
      name: 'demo_users',
      description: 'Demo users for testing',
      category: 'users',
      data: JSON.stringify([
        {
          email: 'demo@minimeai.com',
          name: 'Demo User',
          password: 'demo123',
        },
        {
          email: 'john@example.com',
          name: 'John Doe',
          password: 'password123',
        },
      ]),
      order: 1,
      createdBy: userId,
    });
    count++;
    
    // Demo templates seed
    await this.createSeedData({
      name: 'starter_templates',
      description: 'Starter project templates',
      category: 'templates',
      data: JSON.stringify([
        {
          name: 'React + TypeScript Starter',
          description: 'A simple React app with TypeScript',
          category: 'starter',
          tags: ['react', 'typescript', 'vite'],
          files: [],
          metadata: { framework: 'react', language: 'typescript' },
        },
        {
          name: 'Express API Starter',
          description: 'RESTful API with Express and TypeScript',
          category: 'api',
          tags: ['express', 'typescript', 'rest'],
          files: [],
          metadata: { framework: 'express', language: 'typescript' },
        },
      ]),
      order: 2,
      createdBy: userId,
    });
    count++;
    
    return count;
  }

  /**
   * Log audit trail
   */
  private async logAudit(
    action: string,
    entityType: string,
    entityId: string | null,
    userId: string | undefined,
    details: any,
    status: string,
    duration: number
  ): Promise<void> {
    try {
      await prisma.databaseAuditLog.create({
        data: {
          action,
          entityType,
          entityId,
          userId,
          details,
          status,
          duration,
        },
      });
    } catch (error) {
      console.error('Failed to create audit log:', error);
    }
  }
}

export const seedService = new SeedService();
