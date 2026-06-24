import { NextFunction, Request, Response } from "express";
import { db } from "../../../database/databaseConnection.js";
import { AppError } from "../../utils/appError.js";
import { formatResponse } from "../../utils/responseFormatter.js";

type AuthRequest = Request & {
  user?: {
    id: string;
  };
};

class ProjectController {
  private projectModel = (db as any).project;

  private getUserId(req: Request) {
    const authReq = req as AuthRequest;
    if (!authReq.user?.id) {
      throw new AppError("Unauthorized", 401);
    }
    return authReq.user.id;
  }

  private getParamId(value: string | string[] | undefined) {
    if (!value || Array.isArray(value)) {
      throw new AppError("Invalid id", 400);
    }
    return value;
  }

  async createProject(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const createdProject = await this.projectModel.create({
        data: {
          ...req.body,
          ownerId: userId,
        },
      });

      res.status(201).json(formatResponse(201, "Project created successfully", createdProject));
    } catch (error) {
      next(error);
    }
  }

  async getProjects(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);
      const skip = (page - 1) * limit;
      const where = { ownerId: userId };

      const [projects, total] = await Promise.all([
        this.projectModel.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
        }),
        this.projectModel.count({ where }),
      ]);

      res.status(200).json(
        formatResponse(200, "Projects fetched successfully", {
          projects,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        })
      );
    } catch (error) {
      next(error);
    }
  }

  async getSingleProject(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const projectId = this.getParamId(req.params.id);
      const project = await this.projectModel.findFirst({
        where: { id: projectId, ownerId: userId },
      });

      if (!project) {
        return next(new AppError("Project not found", 404));
      }

      res.status(200).json(formatResponse(200, "Project fetched successfully", project));
    } catch (error) {
      next(error);
    }
  }

  async updateProject(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const projectId = this.getParamId(req.params.id);
      const exists = await this.projectModel.findFirst({
        where: { id: projectId, ownerId: userId },
      });

      if (!exists) {
        return next(new AppError("Project not found", 404));
      }

      const project = await this.projectModel.update({
        where: { id: projectId },
        data: req.body,
      });

      res.status(200).json(formatResponse(200, "Project updated successfully", project));
    } catch (error) {
      next(error);
    }
  }

  async deleteProject(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const projectId = this.getParamId(req.params.id);
      const exists = await this.projectModel.findFirst({
        where: { id: projectId, ownerId: userId },
      });

      if (!exists) {
        return next(new AppError("Project not found", 404));
      }

      await this.projectModel.delete({ where: { id: projectId } });

      res.status(200).json(formatResponse(200, "Project deleted successfully"));
    } catch (error) {
      next(error);
    }
  }
}

export const projectController = new ProjectController();
