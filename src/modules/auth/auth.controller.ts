import jwt, { JwtPayload } from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcrypt";
import { Request, Response, NextFunction } from "express";
import { db } from "../../../database/databaseConnection.js";
import { AppError } from "../../utils/appError.js";
import dotenv from "dotenv";
import { sendEmail } from "../../service/email/sendEmail.js";
import { auditFromRequest, toAuditSnapshot } from "../../service/audit/auditHelpers.js";

dotenv.config();

const formatResponse = (
  statusCode: number,
  message: string,
  data?: Record<string, unknown>
) => ({
  meta: {
    status: statusCode,
    success: statusCode < 400,
    message,
  },
  data,
});

type AuthRequest = Request & {
  user?: {
    id: string;
    role: string;
    name: string;
    isActive: boolean;
    uniqueCode: string | null;
    passwordChangedAt: Date | null;
  };
  userRole?: string;
};

class Auth {
  async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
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
      });

      const token = jwt.sign(
        {
          userId: createdUser.id,
          role: createdUser.role,
          name: createdUser.name,
          isActive: createdUser.isActive,
          uniqueCode: createdUser.uniqueCode,
        },
        process.env.JWT_KEY || "token",
        { expiresIn: "7d" }
      );

      res.status(201).json(
        formatResponse(201, "User registered successfully", {
          token,
          user: {
            id: createdUser.id,
            name: createdUser.name,
            email: createdUser.email,
            role: createdUser.role,
          },
        })
      );
    } catch (error) {
      next(error);
    }
  }

  async signin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { identifier, password } = req.body as { identifier?: string; password?: string };

      if (!identifier || !password) {
        return next(new AppError("Please provide email or phone number and password.", 400));
      }

      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
      const isPhone = /^01[0125][0-9]{8}$/.test(identifier);

      if (!isEmail && !isPhone) {
        return next(new AppError("Invalid email or phone number format.", 400));
      }

      const userData = await userModel.findFirst({
        where: isEmail ? { email: identifier } : { phoneNumber: identifier },
      });

      if (!userData) {
        return next(new AppError("Incorrect email, phone number, or password.", 401));
      }

      const isMatch = await bcrypt.compare(password, userData.password);
      if (!isMatch) {
        return next(new AppError("Incorrect email, phone number, or password.", 401));
      }

      if (!userData.isActive) {
        return next(new AppError("Your account is disabled", 403));
      }

      const token = jwt.sign(
        {
          userId: userData.id,
          role: userData.role,
          name: userData.name,
          isActive: userData.isActive,
          uniqueCode: userData.uniqueCode,
        },
        process.env.JWT_KEY || "token",
        { expiresIn: "7d" }
      );

      const responseData: Record<string, unknown> = {
        token,
        user: {
          id: userData.id,
          name: userData.name,
          role: userData.role,
        },
      };

      if (userData.force_reset_password) {
        responseData.force_reset_password = true;
      }

      res.status(200).json(
        formatResponse(
          200,
          userData.force_reset_password
            ? "Login successful — password reset required"
            : "Logged in successfully",
          responseData
        )
      );

      await auditFromRequest(req, {
        action: "LOGIN",
        entityType: "User",
        entityId: userData.id,
        userId: userData.id,
        userName: userData.name,
        userRole: userData.role,
        newValues: { id: userData.id, name: userData.name, role: userData.role },
      });
    } catch (error) {
      next(error);
    }
  }

  async protectedRoutes(req: Request, res: Response, next: NextFunction): Promise<void> {
    void res;
    const userModel = (db as any).user;
    const authHeader = req.headers.authorization?.trim();
    // console.log(req.headers.authorization);   
    
    if (!authHeader) {
      return next(new AppError("Please login first to access this route", 401));
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : authHeader;

    if (!token) {
      return next(new AppError("Invalid token", 401));
    }
    let decoded: JwtPayload;

    try {
      decoded = jwt.verify(token, process.env.JWT_KEY || "token") as JwtPayload;
    } catch {
      return next(new AppError("Invalid token", 401));
    }

    const user = await userModel.findUnique({
      where: { id: String(decoded.userId) },
      select: {
        id: true,
        role: true,
        name: true,
        isActive: true,
        uniqueCode: true,
        passwordChangedAt: true,
      },
    });

    if (!user) {
      return next(new AppError("User not found", 401));
    }

    if (user.passwordChangedAt && decoded.iat) {
      const changedTime = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (changedTime > decoded.iat) {
        return next(new AppError("Token is expired, please log in again", 401));
      }
    }

    const authReq = req as AuthRequest;
    authReq.user = user;
    authReq.userRole = String(decoded.role ?? user.role);

    next();
  }

  allowedTo(...roles: string[]) {
    return (req: Request, res: Response, next: NextFunction) => {
      void res;
      const authReq = req as AuthRequest;
      if (!authReq.user || !roles.includes(String(authReq.user.role))) {
        return next(
          new AppError("You are not allowed to perform this action on this resource", 403)
        );
      }
      next();
    };
  }

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const authReq = req as AuthRequest;
      const userId = authReq.user?.id;
      if (!userId) {
        return next(new AppError("User not found", 404));
      }

      const user = await userModel.findUnique({ where: { id: userId } });
      if (!user) {
        return next(new AppError("User not found", 404));
      }

      const oldSnapshot = toAuditSnapshot(user);
      const isMatch = await bcrypt.compare((req.body as any).password, user.password);
      if (!isMatch) {
        return next(new AppError("Incorrect password", 401));
      }

      const hashedPassword = await bcrypt.hash((req.body as any).newPassword, 8);

      const updatedUser = await userModel.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          passwordChangedAt: new Date(),
          force_reset_password: false,
        },
      });

      const token = jwt.sign(
        {
          userId: updatedUser.id,
          role: updatedUser.role,
          name: updatedUser.name,
          isActive: updatedUser.isActive,
          uniqueCode: updatedUser.uniqueCode,
        },
        process.env.JWT_KEY || "token",
        { expiresIn: "1d" }
      );

      res.status(200).json(
        formatResponse(200, "Password changed successfully", {
          token,
          user: {
            id: updatedUser.id,
            name: updatedUser.name,
            role: updatedUser.role,
          },
        })
      );

      await auditFromRequest(req, {
        action: "UPDATE",
        entityType: "User",
        entityId: updatedUser.id,
        oldValues: oldSnapshot,
        newValues: {
          id: updatedUser.id,
          name: updatedUser.name,
          role: updatedUser.role,
          passwordChanged: true,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthRequest;
      const user = authReq.user;

      await auditFromRequest(req, {
        action: "LOGOUT",
        entityType: "User",
        entityId: user?.id ?? null,
        newValues: { id: user?.id, name: user?.name, role: user?.role },
      });

      res.status(200).json(formatResponse(200, "Logged out successfully"));
    } catch (error) {
      next(error);
    }
  }

  async forgetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { email } = req.body as { email?: string };
      if (!email) {
        return next(new AppError("Email is required", 400));
      }
      const user = await userModel.findUnique({ where: { email } });

      if (!user) {
        return next(new AppError("There is no account with provided email address", 404));
      }

      const resetCode = crypto.randomInt(100000, 999999).toString();

      await userModel.update({
        where: { id: user.id },
        data: {
          passwordResetToken: resetCode,
          passwordResetTokenExpire: new Date(Date.now() + 10 * 60 * 1000),
        },
      });

      await sendEmail({
        message: `Your reset code is: ${resetCode}`,
        email: String(email),
      });

      res.status(200).json(formatResponse(200, "Reset code sent to email"));
    } catch (error) {
      next(error);
    }
  }

  async verifyResetCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { code } = req.body as { code?: string };
      const user = await userModel.findFirst({
        where: {
          passwordResetToken: code,
          passwordResetTokenExpire: {
            gt: new Date(),
          },
        },
      });

      if (!user) {
        return next(new AppError("Invalid or expired reset code", 400));
      }

      await userModel.update({
        where: { id: user.id },
        data: {
          resetCode: code,
        },
      });

      res.status(200).json(formatResponse(200, "Code verified successfully"));
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userModel = (db as any).user;
      const { email, newPassword } = req.body as {
        email?: string;
        newPassword?: string;
      };
      const user = await userModel.findUnique({ where: { email } });

      if (!user) {
        return next(new AppError("There is no account with provided email address", 404));
      }

      if (!user.resetCode) {
        return next(new AppError("Reset code not verified", 400));
      }

      const hashedPassword = await bcrypt.hash(String(newPassword), 8);
      const updatedUser = await userModel.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetCode: null,
          passwordResetToken: null,
          passwordResetTokenExpire: null,
          passwordChangedAt: new Date(),
        },
      });

      const token = jwt.sign(
        {
          userId: updatedUser.id,
          role: updatedUser.role,
          name: updatedUser.name,
          isActive: updatedUser.isActive,
          uniqueCode: updatedUser.uniqueCode,
        },
        process.env.JWT_KEY || "token",
        { expiresIn: "1d" }
      );

      res.status(200).json(
        formatResponse(200, "Password reset successfully", {
          token,
          user: {
            id: updatedUser.id,
            name: updatedUser.name,
            role: updatedUser.role,
          },
        })
      );
    } catch (error) {
      next(error);
    }
  }
}

export const auth = new Auth();
