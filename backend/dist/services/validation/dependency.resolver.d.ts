/**
 * Dependency Resolver
 * Analyzes code for dependencies and resolves package versions
 */
import { DependencyInfo, DependencyResolution } from '../../types/validation.types';
export declare class DependencyResolver {
    /**
     * Extract dependencies from code
     */
    extractDependencies(code: string, language: string): Promise<string[]>;
    /**
     * Extract import statements from TypeScript/JavaScript
     */
    private extractImports;
    /**
     * Resolve dependencies with version info
     */
    resolveDependencies(packageNames: string[], existingDeps?: Record<string, string>): Promise<DependencyResolution>;
    /**
     * Get dependency information
     */
    private getDependencyInfo;
    /**
     * Generate npm install command
     */
    private generateInstallCommand;
    /**
     * Check for version conflicts
     */
    checkVersionConflicts(dependencies: DependencyInfo[], existingDeps: Record<string, string>): Array<{
        package: string;
        requested: string;
        installed: string;
    }>;
    /**
     * Suggest peer dependencies
     */
    suggestPeerDependencies(packageName: string): Promise<string[]>;
    /**
     * Get common React dependencies
     */
    getCommonReactDependencies(): string[];
    /**
     * Get common types dependencies for a package
     */
    getTypesPackage(packageName: string): string | null;
}
//# sourceMappingURL=dependency.resolver.d.ts.map