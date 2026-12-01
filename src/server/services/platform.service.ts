import { z } from "zod";
import { Types } from "mongoose";
import { Notification, School, SchoolUser, Student, Teacher, DailyAssignment, SCHOOL_STATUSES } from "../models";
import { notFound } from "../http/errors";
import { escapeRegex, paged, type Pagination } from "../utils/common";
import { audit } from "./audit.service";
import type { AuthContext } from "../http/handler";

const X = { crossTenant: true }; // platform-wide queries opt out of tenant guard explicitly

export async function platformStats() {
  const [schools, byStatus, students, teachers, notifications, notifByStatus, assignments] = await Promise.all([
    School.countDocuments(),
    School.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Student.countDocuments({ status: "active" }).setOptions(X),
    Teacher.countDocuments({ isActive: true }).setOptions(X),
    Notification.countDocuments({}).setOptions(X),
    Notification.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]).option(X),
    DailyAssignment.countDocuments({ status: "published" }).setOptions(X),
  ]);
  const toMap = (rows: Array<{ _id: string; n: number }>) => Object.fromEntries(rows.map((r) => [r._id, r.n]));
  return { schools, schoolsByStatus: toMap(byStatus), students, teachers, notifications, notificationsByStatus: toMap(notifByStatus), publishedAssignments: assignments };
}

export const listSchoolsQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(SCHOOL_STATUSES).optional(),
});

export async function listSchools(f: z.infer<typeof listSchoolsQuery>, p: Pagination) {
  const filter: Record<string, unknown> = {};
  if (f.status) filter.status = f.status;
  if (f.q) {
    const rx = new RegExp(escapeRegex(f.q), "i");
    filter.$or = [{ name: rx }, { code: rx }, { email: rx }, { "address.city": rx }];
  }
  const [items, total] = await Promise.all([
    School.find(filter).sort({ createdAt: -1 }).skip(p.skip).limit(p.limit).lean(),
    School.countDocuments(filter),
  ]);
  const ids = items.map((s) => s._id);
  const [studentCounts, teacherCounts] = await Promise.all([
    Student.aggregate([{ $match: { schoolId: { $in: ids }, status: "active" } }, { $group: { _id: "$schoolId", n: { $sum: 1 } } }]).option(X),
    Teacher.aggregate([{ $match: { schoolId: { $in: ids }, isActive: true } }, { $group: { _id: "$schoolId", n: { $sum: 1 } } }]).option(X),
  ]);
  const sc = new Map(studentCounts.map((r) => [String(r._id), r.n]));
  const tc = new Map(teacherCounts.map((r) => [String(r._id), r.n]));
  return paged(
    items.map((s) => ({ ...s, students: sc.get(String(s._id)) ?? 0, teachers: tc.get(String(s._id)) ?? 0 })),
    total,
    p,
  );
}

export async function getSchoolForPlatform(id: string) {
  const school = await School.findById(id).lean();
  if (!school) throw notFound("School");
  const schoolId = new Types.ObjectId(id);
  const [admins, students, teachers, notifications] = await Promise.all([
    SchoolUser.find({ schoolId, role: "school_admin" }).select("name email isActive lastLoginAt").lean(),
    Student.countDocuments({ schoolId, status: "active" }),
    Teacher.countDocuments({ schoolId, isActive: true }),
    Notification.countDocuments({ schoolId }),
  ]);
  return { ...school, admins, students, teachers, notifications };
}

export const setStatusSchema = z.object({
  status: z.enum(["active", "suspended", "deactivated"]),
  reason: z.string().trim().max(300).optional(),
});

export async function setSchoolStatus(auth: AuthContext, id: string, input: z.infer<typeof setStatusSchema>, ip: string) {
  const school = await School.findById(id);
  if (!school) throw notFound("School");
  const prev = school.status;
  school.status = input.status;
  school.statusReason = input.reason;
  if (input.status === "active" && !school.approvedAt) {
    school.approvedAt = new Date();
    school.approvedBy = new Types.ObjectId(auth.userId);
  }
  await school.save();
  audit(auth, `school.${input.status === "active" ? (prev === "pending" ? "approve" : "activate") : input.status === "suspended" ? "suspend" : "deactivate"}`, {
    schoolId: id,
    entityType: "School",
    entityId: id,
    metadata: { from: prev, to: input.status, reason: input.reason },
    ip,
  });
  return school.toObject();
}
