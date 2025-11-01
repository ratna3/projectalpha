"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProject = exports.updateProject = exports.createProject = exports.getProject = exports.getProjects = void 0;
const database_1 = require("../config/database");
const errorHandler_1 = require("../middleware/errorHandler");
const getProjects = async (req, res, next) => {
    try {
        const projects = await database_1.prisma.project.findMany({
            where: { userId: req.user.id },
            include: {
                _count: {
                    select: { files: true },
                },
            },
            orderBy: { updatedAt: 'desc' },
        });
        res.json({
            success: true,
            data: projects,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getProjects = getProjects;
const getProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        const project = await database_1.prisma.project.findFirst({
            where: {
                id,
                userId: req.user.id,
            },
            include: {
                files: true,
            },
        });
        if (!project) {
            throw new errorHandler_1.AppError('Project not found', 404);
        }
        res.json({
            success: true,
            data: project,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getProject = getProject;
const createProject = async (req, res, next) => {
    try {
        const { name, description } = req.body;
        const project = await database_1.prisma.project.create({
            data: {
                name,
                description,
                userId: req.user.id,
            },
        });
        res.status(201).json({
            success: true,
            data: project,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.createProject = createProject;
const updateProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, status } = req.body;
        // Verify ownership
        const existingProject = await database_1.prisma.project.findFirst({
            where: {
                id,
                userId: req.user.id,
            },
        });
        if (!existingProject) {
            throw new errorHandler_1.AppError('Project not found', 404);
        }
        const project = await database_1.prisma.project.update({
            where: { id },
            data: {
                ...(name && { name }),
                ...(description !== undefined && { description }),
                ...(status && { status }),
            },
        });
        res.json({
            success: true,
            data: project,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.updateProject = updateProject;
const deleteProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        // Verify ownership
        const existingProject = await database_1.prisma.project.findFirst({
            where: {
                id,
                userId: req.user.id,
            },
        });
        if (!existingProject) {
            throw new errorHandler_1.AppError('Project not found', 404);
        }
        await database_1.prisma.project.delete({
            where: { id },
        });
        res.json({
            success: true,
            message: 'Project deleted successfully',
        });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteProject = deleteProject;
//# sourceMappingURL=projectController.js.map