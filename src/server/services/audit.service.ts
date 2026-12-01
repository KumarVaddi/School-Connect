import { Types } from "mongoose";
import { AuditLog } from "../models";
import type { AuthContext } from "../http/handler";

/** Fire-and-forget audit entry; never blocks or fails the main request. */
export function audit(
  auth: AuthContext | null,
  action: string,
  opts: { entityType?: string; entityId?: unknown; metadata?: Record<string, unknown>; ip?: string; schoolId?: string } = {},
) {
  const schoolId = opts.schoolId ?? auth?.schoolId;
  AuditLog.create({
    schoolId: schoolId ? new Types.ObjectId(schoolId) : null,
    actorId: auth ? new Types.ObjectId(auth.userId) : undefined,
    actorRole: auth?.role,
    actorName: auth?.name,
    action,
    entityType: opts.entityType,
    entityId: opts.entityId && Types.ObjectId.isValid(String(opts.entityId)) ? new Types.ObjectId(String(opts.entityId)) : undefined,
    metadata: opts.metadata,
    ip: opts.ip,
  }).catch((e) => console.error("[audit] failed", e));
}
