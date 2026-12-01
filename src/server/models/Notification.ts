import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";
import { CHANNELS } from "./DailyAssignment";

export const NOTIFICATION_STATUSES = [
  "pending", // queued, waiting for the worker
  "processing", // claimed by a worker
  "sent", // accepted by the provider
  "delivered", // delivery receipt received
  "read", // WhatsApp read receipt
  "failed", // gave up (retries exhausted or non-retryable error)
  "skipped", // not sent: no consent, opted out, channel off, duplicate number...
] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

const NotificationSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    dailyAssignmentId: { type: ObjectId, ref: "DailyAssignment", required: true },
    studentId: { type: ObjectId, ref: "Student", required: true },
    guardianId: { type: ObjectId, ref: "Guardian" },
    classId: { type: ObjectId, ref: "Class", required: true },
    sectionId: { type: ObjectId, ref: "Section", required: true },
    /** Snapshots so history stays correct if the student/guardian is edited later. */
    studentName: { type: String, required: true },
    guardianName: String,
    className: String,
    sectionName: String,
    workDate: String,
    channel: { type: String, enum: CHANNELS, required: true },
    recipient: String, // E.164
    templateId: { type: ObjectId, ref: "NotificationTemplate" },
    body: { type: String, required: true },
    /** Ordered provider params (WhatsApp body params / SMS DLT variables). */
    params: { type: [String], default: [] },
    status: { type: String, enum: NOTIFICATION_STATUSES, default: "pending" },
    skipReason: String,
    failureReason: String,
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 4 },
    nextAttemptAt: { type: Date, default: () => new Date() },
    lockedAt: Date,
    provider: String,
    providerMessageId: String,
    sentAt: Date,
    deliveredAt: Date,
    readAt: Date,
    /**
     * `${dailyAssignmentId}:${channel}:${recipient}`. A unique partial index
     * guarantees a number never receives the same work twice, even when publish
     * is triggered concurrently. Skipped rows carry no key.
     */
    dedupeKey: String,
  },
  { timestamps: true },
);
NotificationSchema.index(
  { dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } },
);
NotificationSchema.index({ status: 1, nextAttemptAt: 1 }); // worker queue
NotificationSchema.index({ schoolId: 1, dailyAssignmentId: 1, status: 1 });
NotificationSchema.index({ schoolId: 1, createdAt: -1 });
NotificationSchema.index({ schoolId: 1, workDate: -1, status: 1 });
NotificationSchema.index({ schoolId: 1, studentId: 1, createdAt: -1 });
NotificationSchema.index({ providerMessageId: 1 }, { sparse: true });
NotificationSchema.plugin(tenantPlugin);

export const Notification = defineModel("Notification", NotificationSchema);
