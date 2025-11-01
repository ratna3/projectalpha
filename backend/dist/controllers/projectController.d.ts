import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare const getProjects: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getProject: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const createProject: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const updateProject: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteProject: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=projectController.d.ts.map