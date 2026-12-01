import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";

/** Append-only log of important actions. schoolId is null for platform-level actions. */
const AuditLogSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", default: null },
    actorId: ObjectId,
    actorRole: String,
    actorName: String,
    action: { type: String, required: true }, // e.g. "student.create", "assignment.publish"
    entityType: String,
    entityId: ObjectId,
    metadata: Schema.Types.Mixed,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
AuditLogSchema.index({ schoolId: 1, createdAt: -1 });
AuditLogSchema.index({ schoolId: 1, action: 1, createdAt: -1 });

export const AuditLog = defineModel("AuditLog", AuditLogSchema);
