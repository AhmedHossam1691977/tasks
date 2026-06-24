import { Prisma } from "@prisma/client";
import { AppError } from "../utils/appError.js";

type FindFirstModel<T = unknown> = {
  findFirst: (args: { where: Record<string, unknown> }) => Promise<T | null>;
};

class CheckItemFound {
  async checkItem<T>(
    id: string,
    model: FindFirstModel<T>,
    modelName: string,
    options?: { tx?: Prisma.TransactionClient; softDeleteField?: string }
  ): Promise<T> {
    const where: Record<string, unknown> = { id };

    // Optional soft-delete support if a model uses a boolean flag (ex: is_deleted).
    if (options?.softDeleteField) {
      where[options.softDeleteField] = false;
    }

    const queryModel = (options?.tx?.[modelName as keyof Prisma.TransactionClient] ??
      model) as FindFirstModel<T>;

    const item = await queryModel.findFirst({ where });

    if (!item) {
      throw new AppError(`${modelName} not found`, 404);
    }

    return item;
  }
}

export const checkItemFound = new CheckItemFound();
