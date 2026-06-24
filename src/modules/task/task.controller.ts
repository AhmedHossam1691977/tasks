import { NextFunction, Request, Response } from "express";
import { db } from "../../../database/databaseConnection.js";
import { AppError } from "../../utils/appError.js";
import { formatResponse } from "../../utils/responseFormatter.js";

type AuthRequest = Request & {
  user?: {
    id: string;
  };
};

class TaskController {
  private taskModel = (db as any).task;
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

  private async ensureProjectOwnedByUser(projectId: string, userId: string) {
    const project = await this.projectModel.findFirst({
      where: { id: projectId, ownerId: userId },
    });
    if (!project) {
      throw new AppError("Project not found", 404);
    }
  }

  async createTask(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      await this.ensureProjectOwnedByUser(req.body.projectId, userId);

      const task = await this.taskModel.create({
        data: {
          ...req.body,
          dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
        },
      });

      res.status(201).json(formatResponse(201, "Task created successfully", task));
    } catch (error) {
      next(error);
    }
  }

  async getTasksByProject(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const projectId = this.getParamId(req.params.projectId);
      await this.ensureProjectOwnedByUser(projectId, userId);

      const tasks = await this.taskModel.findMany({
        where: {
          projectId,
          ...(req.query.status ? { status: String(req.query.status) } : {}),
          ...(req.query.priority ? { priority: String(req.query.priority) } : {}),
        },
        orderBy: { createdAt: "desc" },
      });

      res.status(200).json(formatResponse(200, "Tasks fetched successfully", tasks));
    } catch (error) {
      next(error);
    }
  }

  async getSingleTask(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const taskId = this.getParamId(req.params.id);
      const task = await this.taskModel.findFirst({
        where: {
          id: taskId,
          project: {
            ownerId: userId,
          },
        },
      });

      if (!task) {
        return next(new AppError("Task not found", 404));
      }

      res.status(200).json(formatResponse(200, "Task fetched successfully", task));
    } catch (error) {
      next(error);
    }
  }

  async updateTask(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const taskId = this.getParamId(req.params.id);
      const exists = await this.taskModel.findFirst({
        where: {
          id: taskId,
          project: {
            ownerId: userId,
          },
        },
      });

      if (!exists) {
        return next(new AppError("Task not found", 404));
      }

      const task = await this.taskModel.update({
        where: { id: taskId },
        data: {
          ...req.body,
          ...(req.body.dueDate !== undefined
            ? { dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null }
            : {}),
        },
      });

      res.status(200).json(formatResponse(200, "Task updated successfully", task));
    } catch (error) {
      next(error);
    }
  }

  async deleteTask(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = this.getUserId(req);
      const taskId = this.getParamId(req.params.id);
      const exists = await this.taskModel.findFirst({
        where: {
          id: taskId,
          project: {
            ownerId: userId,
          },
        },
      });

      if (!exists) {
        return next(new AppError("Task not found", 404));
      }

      await this.taskModel.delete({
        where: { id: taskId },
      });

      res.status(200).json(formatResponse(200, "Task deleted successfully"));
    } catch (error) {
      next(error);
    }
  }
}
export const taskController = new TaskController();
