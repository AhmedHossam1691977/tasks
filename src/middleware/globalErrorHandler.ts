import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";
import { AppError } from "../utils/appError.js";

class ErrorHandling {
  public handleError(
    err: unknown,
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    // Keep signature compatible with Express error middleware.
    void req;
    void next;

    const error = err as any;
    console.error(`Error: ${error?.message ?? "Unknown error"}`, error?.stack);

    let statusCode = 500;
    let message = "Internal server error";
    let context: Record<string, unknown> =
      process.env.NODE_ENV === "development" && error?.stack
        ? { stack: error.stack }
        : {};

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        statusCode = 400;
        message = "Unique constraint failed";
        context =
          process.env.NODE_ENV === "development"
            ? {
                target: (error.meta?.target as string[] | string | undefined) ?? [],
              }
            : {};
      } else if (error.code === "P2025") {
        statusCode = 404;
        message = "Record not found";
      } else if (error.code === "P1000") {
        statusCode = 500;
        message = "Database authentication failed";
        context = process.env.NODE_ENV === "development" ? { code: error.code } : {};
      } else {
        statusCode = 400;
        message = "Database operation failed";
        context =
          process.env.NODE_ENV === "development"
            ? {
                code: error.code,
                ...(error.meta ? { meta: error.meta } : {}),
              }
            : {};
      }
    }

    if (error instanceof Prisma.PrismaClientValidationError) {
      statusCode = 400;
      message = "Validation error";
      context = process.env.NODE_ENV === "development" ? { reason: error.message } : {};
    }

    if (error instanceof Prisma.PrismaClientInitializationError) {
      statusCode = 500;
      message = "Database connection failed";
    }

    if (error?.name === "JsonWebTokenError") {
      statusCode = 401;
      message = "Invalid token. Please log in again.";
      context = {};
    }

    if (error?.name === "TokenExpiredError") {
      statusCode = 401;
      message = "Your token has expired. Please log in again.";
      context = {};
    }

    if (error instanceof AppError) {
      statusCode = error.statusCode;
      message = error.message;
      context = error.context ?? context;
    }

    return res.status(statusCode).json({
      meta: {
        status: statusCode,
        success: false,
      },
      error: {
        message,
        context: Object.keys(context).length > 0 ? context : undefined,
      },
    });
  }
}

export const errorHandling = new ErrorHandling();
