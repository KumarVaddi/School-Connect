import { Types } from "mongoose";
import { env } from "../config/env";
import { signFileToken } from "../auth/jwt";
import {
  DailyAssignment,
  Guardian,
  Notification,
  NotificationPreference,
  School,
  SchoolClass,
  Section,
  Student,
  type Channel,
} from "../models";
import { formatDisplayDate } from "../utils/common";
import { buildParams, render, resolveTemplate, workVars } from "./template";
import { getProvider } from "./providers";
import { kickWorker } from "./worker";

export interface QueueSummary {
  students: number;
  queued: number;
  skipped: number;
  duplicates: number;
}

/**
 * Builds one Notification row per (student, guardian number, channel) for a
 * published assignment. Rows that must not be sent are stored as "skipped"
 * with a reason, so the admin can see exactly why a parent got nothing.
 *
 * Duplicate prevention:
 *  - within one publish, a number shared by siblings in the same section is messaged once;
 *  - across concurrent publishes, the unique `dedupeKey` index rejects repeats.
 */
export async function queueAssignmentNotifications(assignmentId: Types.ObjectId, schoolId: Types.ObjectId): Promise<QueueSummary> {
  const a = await DailyAssignment.findOne({ _id: assignmentId, schoolId }).lean();
  if (!a || a.status !== "published") throw new Error("Assignment is not published");

  const [school, cls, sections, students] = await Promise.all([
    School.findById(schoolId).lean(),
    SchoolClass.findOne({ _id: a.classId, schoolId }).lean(),
    Section.find({ schoolId, _id: { $in: a.sectionIds } }).lean(),
    Student.find({
      schoolId,
      academicYearId: a.academicYearId,
      classId: a.classId,
      sectionId: { $in: a.sectionIds },
      status: "active",
    })
      .select("name sectionId")
      .sort({ sectionId: 1, rollNo: 1, name: 1 })
      .lean(),
  ]);
  if (!school || !cls) throw new Error("School or class missing");

  const studentIds = students.map((s) => s._id);
  const guardians = await Guardian.find({ schoolId, studentId: { $in: studentIds } }).sort({ isPrimary: -1 }).lean();
  const prefs = await NotificationPreference.find({ schoolId, guardianId: { $in: guardians.map((g) => g._id) } }).lean();
  const prefByGuardian = new Map(prefs.map((p) => [String(p.guardianId), p]));
  const guardiansByStudent = new Map<string, typeof guardians>();
  for (const g of guardians) {
    const k = String(g.studentId);
    guardiansByStudent.set(k, [...(guardiansByStudent.get(k) ?? []), g]);
  }
  const sectionName = new Map(sections.map((s) => [String(s._id), s.name]));

  // Signed, expiring links so parents can open attachments without logging in.
  const allAttachments = [...a.attachments, ...a.subjects.flatMap((s) => s.attachments)];
  const links = await Promise.all(
    allAttachments.map(async (f) => `${env.appUrl}/f/${await signFileToken(f.key, String(schoolId), env.notifications.attachmentLinkDays)}`),
  );
  const wv = workVars(a.subjects, links);

  const channelState = {} as Record<Channel, { ok: boolean; reason?: string; template?: Awaited<ReturnType<typeof resolveTemplate>> }>;
  for (const ch of a.channels as Channel[]) {
    const enabled = school.settings?.[ch]?.enabled;
    const provider = getProvider(ch);
    channelState[ch] = !enabled
      ? { ok: false, reason: `${ch.toUpperCase()} is not enabled for this school` }
      : !provider
        ? { ok: false, reason: `${ch.toUpperCase()} provider credentials are not configured` }
        : { ok: true, template: await resolveTemplate(schoolId, ch) };
  }

  const docs: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  const date = formatDisplayDate(a.date);
  const schoolName = school.settings?.messageSignature || school.name;

  for (const st of students) {
    const secName = sectionName.get(String(st.sectionId)) ?? "";
    const vars = { ...wv, studentName: st.name, className: cls.name, sectionName: secName, date, schoolName, parentName: "Parent" };
    const base = {
      schoolId,
      dailyAssignmentId: a._id,
      studentId: st._id,
      classId: a.classId,
      sectionId: st.sectionId,
      studentName: st.name,
      className: cls.name,
      sectionName: secName,
      workDate: a.date,
      maxAttempts: env.notifications.maxAttempts,
    };
    const gs = guardiansByStudent.get(String(st._id)) ?? [];

    for (const ch of a.channels as Channel[]) {
      const state = channelState[ch];
      const fallbackBody = render(state.template?.body ?? "", vars) || "(not sent)";
      if (!gs.length) {
        docs.push({ ...base, channel: ch, body: fallbackBody, status: "skipped", skipReason: "No parent contact registered" });
        continue;
      }
      for (const g of gs) {
        const gvars = { ...vars, parentName: g.name };
        const body = state.template ? render(state.template.body, gvars) : fallbackBody;
        const params = state.template ? buildParams(state.template.paramOrder ?? [], gvars) : [];
        const row = { ...base, guardianId: g._id, guardianName: g.name, channel: ch, body, params, templateId: state.template?._id };
        const pref = prefByGuardian.get(String(g._id));

        let skip: string | undefined;
        if (!state.ok) skip = state.reason;
        else if (!pref || pref.consentStatus === "pending") skip = "Parent consent not recorded";
        else if (pref.consentStatus === "withdrawn") skip = "Parent opted out";
        else if (!pref.channels?.[ch]) skip = `Parent turned off ${ch.toUpperCase()}`;
        if (skip) {
          docs.push({ ...row, recipient: g.phone, status: "skipped", skipReason: skip });
          continue;
        }

        const numbers = [g.phone, pref?.includeAlternatePhone ? g.alternatePhone : undefined].filter(Boolean) as string[];
        for (const num of numbers) {
          const dedupeKey = `${a._id}:${ch}:${num}`;
          if (seen.has(dedupeKey)) {
            docs.push({ ...row, recipient: num, status: "skipped", skipReason: "Same number already notified (sibling)" });
            continue;
          }
          seen.add(dedupeKey);
          docs.push({ ...row, recipient: num, status: "pending", dedupeKey, nextAttemptAt: new Date() });
        }
      }
    }
  }

  let duplicates = 0;
  if (docs.length) {
    try {
      await Notification.insertMany(docs, { ordered: false });
    } catch (e) {
      const err = e as { writeErrors?: Array<{ code?: number; err?: { code?: number } }> };
      const errs = err.writeErrors ?? [];
      const allDup = errs.length > 0 && errs.every((w) => (w.code ?? w.err?.code) === 11000);
      if (!allDup) throw e;
      duplicates = errs.length;
    }
  }
  kickWorker();

  const queued = docs.filter((d) => d.status === "pending").length - duplicates;
  return { students: students.length, queued, skipped: docs.filter((d) => d.status === "skipped").length, duplicates };
}
