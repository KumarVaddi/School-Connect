import { z } from "zod";
import { Types } from "mongoose";
import { DailyAssignment, Notification, NOTIFICATION_STATUSES, CHANNELS, NotificationTemplate } from "../models";
import { badRequest, notFound } from "../http/errors";
import { escapeRegex, paged, type Pagination } from "../utils/common";
import { maskPhone } from "../utils/phone";
import { kickWorker } from "../notifications/worker";
import { DEFAULT_TEMPLATES } from "../notifications/template";
import { audit } from "./audit.service";
import type { SchoolAuthContext } from "../http/handler";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const historyQuery = z.object({
  q: z.string().trim().max(80).optional(),
  from: ymd.optional(),
  to: ymd.optional(),
  classId: objectId.optional(),
  sectionId: objectId.optional(),
  channel: z.enum(CHANNELS).optional(),
  status: z.enum([...NOTIFICATION_STATUSES, "sent_any"] as [string, ...string[]]).optional(),
  assignmentId: objectId.optional(),
});

function buildFilter(auth: SchoolAuthContext, f: z.infer<typeof historyQuery>) {
  const filter: Record<string, unknown> = { schoolId: auth.schoolOid };
  if (f.from || f.to) filter.workDate = { ...(f.from ? { $gte: f.from } : {}), ...(f.to ? { $lte: f.to } : {}) };
  if (f.classId) filter.classId = new Types.ObjectId(f.classId);
  if (f.sectionId) filter.sectionId = new Types.ObjectId(f.sectionId);
  if (f.channel) filter.channel = f.channel;
  if (f.status === "sent_any") filter.status = { $in: ["sent", "delivered", "read"] };
  else if (f.status) filter.status = f.status;
  if (f.assignmentId) filter.dailyAssignmentId = new Types.ObjectId(f.assignmentId);
  if (f.q) {
    const digits = f.q.replace(/\D/g, "");
    const rx = new RegExp(escapeRegex(f.q), "i");
    filter.$or = [{ studentName: rx }, { guardianName: rx }, ...(digits.length >= 4 ? [{ recipient: new RegExp(escapeRegex(digits)) }] : [])];
  }
  return filter;
}

const SELECT =
  "createdAt workDate studentName guardianName className sectionName channel recipient status skipReason failureReason attempts sentAt deliveredAt body dailyAssignmentId";

export async function listHistory(auth: SchoolAuthContext, f: z.infer<typeof historyQuery>, p: Pagination) {
  const filter = buildFilter(auth, f);
  const [items, total] = await Promise.all([
    Notification.find(filter).select(SELECT).sort({ createdAt: -1, _id: -1 }).skip(p.skip).limit(p.limit).lean(),
    Notification.countDocuments(filter),
  ]);
  return paged(items.map((n) => ({ ...n, recipient: maskPhone(n.recipient) })), total, p);
}

const csvCell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV export (UTF-8 with BOM so Excel shows Telugu/Hindi correctly). Max 50k rows. */
export async function exportHistoryCsv(auth: SchoolAuthContext, f: z.infer<typeof historyQuery>): Promise<string> {
  const rows = await Notification.find(buildFilter(auth, f)).select(SELECT).sort({ createdAt: -1 }).limit(50_000).lean();
  const header = ["Date & Time", "Work Date", "Student", "Parent", "Mobile", "Class", "Section", "Channel", "Status", "Reason", "Attempts", "Message"];
  const lines = rows.map((n) =>
    [
      new Date(n.createdAt as Date).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      n.workDate,
      n.studentName,
      n.guardianName,
      maskPhone(n.recipient),
      n.className,
      n.sectionName,
      n.channel,
      n.status,
      n.failureReason || n.skipReason || "",
      n.attempts,
      n.body,
    ]
      .map(csvCell)
      .join(","),
  );
  audit(auth, "notification.export", { metadata: { rows: rows.length, filters: f } });
  return "﻿" + [header.join(","), ...lines].join("\r\n");
}

export const resendSchema = z
  .object({
    assignmentId: objectId.optional(),
    notificationIds: z.array(objectId).max(1000).optional(),
  })
  .refine((v) => v.assignmentId || v.notificationIds?.length, { message: "Choose what to resend" });

/**
 * Re-queues FAILED notifications only. The same row is reused (same dedupe key),
 * so a parent who already received the message is never messaged twice.
 */
export async function resendFailed(auth: SchoolAuthContext, input: z.infer<typeof resendSchema>, ip: string) {
  const filter: Record<string, unknown> = { schoolId: auth.schoolOid, status: "failed" };
  if (input.assignmentId) filter.dailyAssignmentId = new Types.ObjectId(input.assignmentId);
  if (input.notificationIds?.length) filter._id = { $in: input.notificationIds.map((i) => new Types.ObjectId(i)) };
  const res = await Notification.updateMany(filter, {
    $set: { status: "pending", attempts: 0, nextAttemptAt: new Date(), failureReason: null, lockedAt: null },
  });
  if (res.modifiedCount) kickWorker();
  audit(auth, "notification.resend", { metadata: { ...input, count: res.modifiedCount }, ip });
  return { requeued: res.modifiedCount };
}

/* ---------------- Templates ---------------- */

export const templateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  channel: z.enum(CHANNELS),
  body: z.string().trim().min(10).max(2000),
  dltTemplateId: z.string().trim().regex(/^(\d{10,25})?$/, "DLT Template ID must be numeric").optional(),
  whatsappTemplateName: z.string().trim().regex(/^([a-z0-9_]{1,512})?$/, "Use lowercase letters, numbers and _").optional(),
  whatsappLanguage: z.string().trim().max(10).optional(),
  paramOrder: z.array(z.string().regex(/^\w+$/)).max(10).optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function listTemplates(auth: SchoolAuthContext) {
  const own = await NotificationTemplate.find({ schoolId: auth.schoolOid }).sort({ channel: 1, isDefault: -1 }).lean();
  return { templates: own, defaults: DEFAULT_TEMPLATES };
}

export async function saveTemplate(auth: SchoolAuthContext, id: string | null, input: z.infer<typeof templateSchema>) {
  if (input.channel === "sms" && /[^\x00-\x7F]/.test(input.body) === false && input.body.length > 1000) {
    throw badRequest("SMS template is too long");
  }
  if (input.isDefault) {
    await NotificationTemplate.updateMany({ schoolId: auth.schoolOid, channel: input.channel }, { isDefault: false });
  }
  let doc;
  if (id) {
    doc = await NotificationTemplate.findOneAndUpdate({ _id: id, schoolId: auth.schoolOid }, input, { returnDocument: "after", runValidators: true }).lean();
    if (!doc) throw notFound("Template");
  } else {
    doc = (await NotificationTemplate.create({ ...input, schoolId: auth.schoolOid })).toObject();
  }
  audit(auth, id ? "template.update" : "template.create", { entityType: "NotificationTemplate", entityId: doc._id });
  return doc;
}

export async function deleteTemplate(auth: SchoolAuthContext, id: string) {
  const d = await NotificationTemplate.findOneAndDelete({ _id: id, schoolId: auth.schoolOid }).lean();
  if (!d) throw notFound("Template");
  audit(auth, "template.delete", { entityType: "NotificationTemplate", entityId: id });
}

export async function assertAssignmentInSchool(auth: SchoolAuthContext, id: string) {
  if (!(await DailyAssignment.exists({ _id: id, schoolId: auth.schoolOid }))) throw notFound("Daily work");
}
