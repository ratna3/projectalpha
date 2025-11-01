/**
 * Dependency Resolver
 * Analyzes code for dependencies and resolves package versions
 */

import * as ts from 'typescript';
import packageJson from 'package-json';
import * as semver from 'semver';
import {
  DependencyInfo,
  DependencyResolution,
} from '../../types/validation.types';

export class DependencyResolver {
  /**
   * Extract dependencies from code
   */
  async extractDependencies(code: string, language: string): Promise<string[]> {
    const dependencies = new Set<string>();

    try {
      if (language === 'typescript' || language === 'tsx' || language === 'javascript' || language === 'jsx') {
        const imports = this.extractImports(code);
        imports.forEach((imp) => dependencies.add(imp));
      }
    } catch (error) {
      console.error('Error extracting dependencies:', error);
    }

    return Array.from(dependencies);
  }

  /**
   * Extract import statements from TypeScript/JavaScript
   */
  private extractImports(code: string): string[] {
    const imports: string[] = [];
    const sourceFile = ts.createSourceFile(
      'temp.tsx',
      code,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX
    );

    const visit = (node: ts.Node): void => {
      if (ts.isImportDeclaration(node)) {
        const moduleSpecifier = node.moduleSpecifier;
        if (ts.isStringLiteral(moduleSpecifier)) {
          const importPath = moduleSpecifier.text;
          // Only add npm packages (not relative imports)
          if (!importPath.startsWith('.') && !importPath.startsWith('/')) {
            // Extract package name (handle scoped packages)
            const packageName = importPath.startsWith('@')
              ? importPath.split('/').slice(0, 2).join('/')
              : importPath.split('/')[0];
            imports.push(packageName);
          }
        }
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return [...new Set(imports)]; // Remove duplicates
  }

  /**
   * Resolve dependencies with version info
   */
  async resolveDependencies(
    packageNames: string[],
    existingDeps?: Record<string, string>
  ): Promise<DependencyResolution> {
    const dependencies: DependencyInfo[] = [];
    const conflicts: Array<{ package: string; requested: string[]; resolution: string }> = [];
    const missing: string[] = [];

    for (const packageName of packageNames) {
      try {
        const depInfo = await this.getDependencyInfo(packageName, existingDeps);
        dependencies.push(depInfo);

        if (!depInfo.installed) {
          missing.push(packageName);
        }
      } catch (error) {
        // Package might not exist on npm
        missing.push(packageName);
        dependencies.push({
          name: packageName,
          type: 'npm',
          required: true,
          installed: false,
        });
      }
    }

    // Generate install command
    const installCommand = this.generateInstallCommand(missing);

    return {
      dependencies,
      conflicts,
      missing,
      installCommand,
      summary: {
        total: dependencies.length,
        missing: missing.length,
        conflicts: conflicts.length,
        deprecated: dependencies.filter((d) => d.deprecated).length,
      },
    };
  }

  /**
   * Get dependency information
   */
  private async getDependencyInfo(
    packageName: string,
    existingDeps?: Record<string, string>
  ): Promise<DependencyInfo> {
    try {
      // Fetch package metadata from npm
      const metadata = await packageJson(packageName);

      const latestVersion = metadata.version;
      const installed = existingDeps ? packageName in existingDeps : false;
      const currentVersion = existingDeps?.[packageName];

      // Determine dependency type
      const type = packageName.startsWith('@types/') ? 'types' : 'npm';

      return {
        name: packageName,
        version: currentVersion || latestVersion,
        latestVersion,
        type,
        required: true,
        installed,
        deprecated: metadata.deprecated !== undefined,
        securityIssues: [], // TODO: Integrate with npm audit
      };
    } catch (error) {
      // If package fetch fails, return basic info
      return {
        name: packageName,
        type: packageName.startsWith('@types/') ? 'types' : 'npm',
        required: true,
        installed: false,
      };
    }
  }

  /**
   * Generate npm install command
   */
  private generateInstallCommand(packages: string[]): string {
    if (packages.length === 0) {
      return '';
    }

    const npmPackages = packages.filter((p) => !p.startsWith('@types/'));
    const typePackages = packages.filter((p) => p.startsWith('@types/'));

    const commands: string[] = [];

    if (npmPackages.length > 0) {
      commands.push(`npm install ${npmPackages.join(' ')}`);
    }

    if (typePackages.length > 0) {
      commands.push(`npm install --save-dev ${typePackages.join(' ')}`);
    }

    return commands.join(' && ');
  }

  /**
   * Check for version conflicts
   */
  checkVersionConflicts(
    dependencies: DependencyInfo[],
    existingDeps: Record<string, string>
  ): Array<{ package: string; requested: string; installed: string }> {
    const conflicts: Array<{ package: string; requested: string; installed: string }> = [];

    dependencies.forEach((dep) => {
      if (dep.version && existingDeps[dep.name]) {
        const requestedVersion = dep.version;
        const installedVersion = existingDeps[dep.name];

        // Check if versions are compatible
        if (requestedVersion && installedVersion) {
          const compatible = semver.satisfies(installedVersion, requestedVersion);
          if (!compatible) {
            conflicts.push({
              package: dep.name,
              requested: requestedVersion,
              installed: installedVersion,
            });
          }
        }
      }
    });

    return conflicts;
  }

  /**
   * Suggest peer dependencies
   */
  async suggestPeerDependencies(packageName: string): Promise<string[]> {
    try {
      const metadata = await packageJson(packageName);
      const peerDeps = metadata.peerDependencies || {};
      return Object.keys(peerDeps);
    } catch (error) {
      return [];
    }
  }

  /**
   * Get common React dependencies
   */
  getCommonReactDependencies(): string[] {
    return ['react', 'react-dom'];
  }

  /**
   * Get common types dependencies for a package
   */
  getTypesPackage(packageName: string): string | null {
    // Skip packages that already include types
    const packagesWithTypes = ['typescript', '@types/', 'vite', 'vitest'];
    if (packagesWithTypes.some((p) => packageName.includes(p))) {
      return null;
    }

    return `@types/${packageName}`;
  }
}
