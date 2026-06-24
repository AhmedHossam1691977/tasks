import bcrypt from "bcrypt";
import { Request, Response, NextFunction } from "express";
import { db } from "../../../database/databaseConnection.js";
import { AppError } from "../../utils/appError.js";
import { formatResponse } from "../../utils/responseFormatter.js";

type AuthRequest = Request & {
  user?: {
    id: string;
    role: string;
    name: string;
  };
};

class UserController {
  async createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { name, email, phoneNumber, password, role } = req.body as {
        name: string;
        email: string;
        phoneNumber?: string;
        password: string;
        role?: "ADMIN" | "MEMBER";
      };

      const existingUser = await userModel.findFirst({
        where: {
          OR: [{ email }, ...(phoneNumber ? [{ phoneNumber }] : [])],
        },
      });

      if (existingUser) {
        return next(new AppError("Email or phone number already exists", 409));
      }

      const hashedPassword = await bcrypt.hash(password, 8);
      const createdUser = await userModel.create({
        data: {
          name,
          email,
          phoneNumber: phoneNumber ?? null,
          password: hashedPassword,
          role: role ?? "MEMBER",
        },
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      });

      res.status(201).json(formatResponse(201, "User created successfully", createdUser));
    } catch (error) {
      next(error);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const authReq = req as AuthRequest;

      if (!authReq.user?.id) {
        return next(new AppError("Unauthorized", 401));
      }

      const user = await userModel.findUnique({
        where: { id: authReq.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        return next(new AppError("User not found", 404));
      }

      res.status(200).json(formatResponse(200, "User fetched successfully", user));
    } catch (error) {
      next(error);
    }
  }

  async getAllUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);
      const skip = (page - 1) * limit;

      const search = String(req.query.search ?? "").trim();
      const role = req.query.role ? String(req.query.role) : undefined;
      const isActive =
        req.query.isActive === undefined ? undefined : String(req.query.isActive) === "true";

      const where: Record<string, unknown> = {};

      if (search) {
        where.OR = [{ name: { contains: search } }, { email: { contains: search } }];
      }
      if (role) where.role = role;
      if (typeof isActive === "boolean") where.isActive = isActive;

      const [users, total] = await Promise.all([
        userModel.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            email: true,
            phoneNumber: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        }),
        userModel.count({ where }),
      ]);

      res.status(200).json(
        formatResponse(200, "Users fetched successfully", {
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
          users,
        })
      );
    } catch (error) {
      next(error);
    }
  }

  async getSingleUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { id } = req.params;

      const user = await userModel.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          role: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!user) {
        return next(new AppError("User not found", 404));
      }

      res.status(200).json(formatResponse(200, "User fetched successfully", user));
    } catch (error) {
      next(error);
    }
  }

  async updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const authReq = req as AuthRequest;

      if (!authReq.user?.id) {
        return next(new AppError("Unauthorized", 401));
      }

      const { name, phoneNumber } = req.body as { name?: string; phoneNumber?: string };
      const data: Record<string, unknown> = {};
      if (name !== undefined) data.name = name;
      if (phoneNumber !== undefined) data.phoneNumber = phoneNumber;

      const updatedUser = await userModel.update({
        where: { id: authReq.user.id },
        data,
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          role: true,
          isActive: true,
          updatedAt: true,
        },
      });

      res.status(200).json(formatResponse(200, "Profile updated successfully", updatedUser));
    } catch (error) {
      next(error);
    }
  }

  async updateUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { id } = req.params;
      const { name, phoneNumber } = req.body as { name?: string; phoneNumber?: string };

      const user = await userModel.findUnique({ where: { id } });
      if (!user) {
        return next(new AppError("User not found", 404));
      }

      const data: Record<string, unknown> = {};
      if (name !== undefined) data.name = name;
      if (phoneNumber !== undefined) data.phoneNumber = phoneNumber;

      const updatedUser = await userModel.update({
        where: { id },
        data,
        select: {
          id: true,
          name: true,
          email: true,
          phoneNumber: true,
          role: true,
          isActive: true,
          updatedAt: true,
        },
      });

      res.status(200).json(formatResponse(200, "User updated successfully", updatedUser));
    } catch (error) {
      next(error);
    }
  }

  async updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { id } = req.params;
      const { isActive } = req.body as { isActive: boolean };

      const user = await userModel.findUnique({ where: { id } });
      if (!user) {
        return next(new AppError("User not found", 404));
      }

      const updatedUser = await userModel.update({
        where: { id },
        data: { isActive },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          updatedAt: true,
        },
      });

      res.status(200).json(formatResponse(200, "User status updated successfully", updatedUser));
    } catch (error) {
      next(error);
    }
  }

  async deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { id } = req.params;

      const user = await userModel.findUnique({ where: { id } });
      if (!user) {
        return next(new AppError("User not found", 404));
      }

      await userModel.delete({ where: { id } });
      res.status(200).json(formatResponse(200, "User deleted successfully"));
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { id } = req.params;

      const user = await userModel.findUnique({ where: { id } });
      if (!user) {
        return next(new AppError("User not found", 404));
      }

      const tempPassword = "12345678";
      const hashedPassword = await bcrypt.hash(tempPassword, 8);

      const updatedUser = await userModel.update({
        where: { id },
        data: {
          password: hashedPassword,
          force_reset_password: true,
          passwordChangedAt: new Date(),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          force_reset_password: true,
          updatedAt: true,
        },
      });

      res.status(200).json(
        formatResponse(200, "Password reset successfully", {
          user: updatedUser,
          temporaryPassword: tempPassword,
        })
      );
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
