import { Request } from "express";

type AuditPayload = {
  action: string;
  entityType: string;
  entityId?: string | null;
  userId?: string | null;
  userName?: string | null;
  userRole?: string | null;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
};

export const toAuditSnapshot = <T extends Record<string, unknown>>(data: T) => ({
  ...data,
});

export const auditFromRequest = async (req: Request, payload: AuditPayload) => {
  void req;
  void payload;
  return Promise.resolve();
};
