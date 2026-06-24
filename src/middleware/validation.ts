import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/appError.js";

type ValidationSchema = {
  validate: (
    value: Record<string, unknown>,
    options?: { abortEarly?: boolean }
  ) => {
    error?: {
      details: Array<{ message: string }>;
    };
  };
};

class ValidationMiddleware {
  validate(schema: ValidationSchema) {
    return (req: Request, res: Response, next: NextFunction) => {
      void res;

      const filter = { ...req.params, ...req.body, ...req.query };
      const { error } = schema.validate(filter, { abortEarly: false });

      if (!error) {
        return next();
      }

      const errMsg = error.details.map((val) => val.message);
      return next(new AppError(errMsg.join(", "), 400));
    };
  }
}

export const validationMiddleware = new ValidationMiddleware();
