"use strict";
/**
 * Dependency Resolver
 * Analyzes code for dependencies and resolves package versions
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DependencyResolver = void 0;
const ts = __importStar(require("typescript"));
const package_json_1 = __importDefault(require("package-json"));
const semver = __importStar(require("semver"));
class DependencyResolver {
    /**
     * Extract dependencies from code
     */
    async extractDependencies(code, language) {
        const dependencies = new Set();
        try {
            if (language === 'typescript' || language === 'tsx' || language === 'javascript' || language === 'jsx') {
                const imports = this.extractImports(code);
                imports.forEach((imp) => dependencies.add(imp));
            }
        }
        catch (error) {
            console.error('Error extracting dependencies:', error);
        }
        return Array.from(dependencies);
    }
    /**
     * Extract import statements from TypeScript/JavaScript
     */
    extractImports(code) {
        const imports = [];
        const sourceFile = ts.createSourceFile('temp.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
        const visit = (node) => {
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
    async resolveDependencies(packageNames, existingDeps) {
        const dependencies = [];
        const conflicts = [];
        const missing = [];
        for (const packageName of packageNames) {
            try {
                const depInfo = await this.getDependencyInfo(packageName, existingDeps);
                dependencies.push(depInfo);
                if (!depInfo.installed) {
                    missing.push(packageName);
                }
            }
            catch (error) {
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
    async getDependencyInfo(packageName, existingDeps) {
        try {
            // Fetch package metadata from npm
            const metadata = await (0, package_json_1.default)(packageName);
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
        }
        catch (error) {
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
    generateInstallCommand(packages) {
        if (packages.length === 0) {
            return '';
        }
        const npmPackages = packages.filter((p) => !p.startsWith('@types/'));
        const typePackages = packages.filter((p) => p.startsWith('@types/'));
        const commands = [];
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
    checkVersionConflicts(dependencies, existingDeps) {
        const conflicts = [];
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
    async suggestPeerDependencies(packageName) {
        try {
            const metadata = await (0, package_json_1.default)(packageName);
            const peerDeps = metadata.peerDependencies || {};
            return Object.keys(peerDeps);
        }
        catch (error) {
            return [];
        }
    }
    /**
     * Get common React dependencies
     */
    getCommonReactDependencies() {
        return ['react', 'react-dom'];
    }
    /**
     * Get common types dependencies for a package
     */
    getTypesPackage(packageName) {
        // Skip packages that already include types
        const packagesWithTypes = ['typescript', '@types/', 'vite', 'vitest'];
        if (packagesWithTypes.some((p) => packageName.includes(p))) {
            return null;
        }
        return `@types/${packageName}`;
    }
}
exports.DependencyResolver = DependencyResolver;
//# sourceMappingURL=dependency.resolver.js.map