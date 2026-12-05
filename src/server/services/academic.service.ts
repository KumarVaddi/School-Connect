import { z } from "zod";
import { Types } from "mongoose";
import { AcademicYear, DailyAssignment, School, SchoolClass, Section, Student, Subject, Teacher, TeacherAssignment } from "../models";
import { badRequest, conflict, notFound } from "../http/errors";
import { audit } from "./audit.service";
import type { SchoolAuthContext } from "../http/handler";
import { getTeacherScope } from "./teacher.service";

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");

/* ---------------- Academic years ---------------- */

export const yearSchema = z
  .object({
    name: z.string().regex(/^\d{4}-\d{4}$/, "Use the format 2026-2027"),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    isCurrent: z.boolean().optional(),
  })
  .refine((v) => v.endDate > v.startDate, { message: "End date must be after start date", path: ["endDate"] });

export async function listYears(auth: SchoolAuthContext) {
  return AcademicYear.find({ schoolId: auth.schoolOid }).sort({ startDate: -1 }).lean();
}

export async function createYear(auth: SchoolAuthContext, input: z.infer<typeof yearSchema>) {
  const year = await AcademicYear.create({ ...input, schoolId: auth.schoolOid, isCurrent: false });
  const hasCurrent = await AcademicYear.exists({ schoolId: auth.schoolOid, isCurrent: true });
  if (input.isCurrent || !hasCurrent) await setCurrentYear(auth, String(year._id));
  audit(auth, "academic_year.create", { entityType: "AcademicYear", entityId: year._id, metadata: { name: input.name } });
  return year.toObject();
}

export async function setCurrentYear(auth: SchoolAuthContext, id: string) {
  const year = await AcademicYear.findOne({ _id: id, schoolId: auth.schoolOid });
  if (!year) throw notFound("Academic year");
  await AcademicYear.updateMany({ schoolId: auth.schoolOid, _id: { $ne: year._id } }, { isCurrent: false });
  year.isCurrent = true;
  await year.save();
  await School.updateOne({ _id: auth.schoolOid }, { currentAcademicYearId: year._id });
  audit(auth, "academic_year.set_current", { entityType: "AcademicYear", entityId: id });
  return year.toObject();
}

export async function updateYear(auth: SchoolAuthContext, id: string, input: Partial<z.infer<typeof yearSchema>>) {
  const { isCurrent, ...rest } = input;
  const year = await AcademicYear.findOneAndUpdate({ _id: id, schoolId: auth.schoolOid }, rest, { returnDocument: "after", runValidators: true }).lean();
  if (!year) throw notFound("Academic year");
  if (isCurrent) return setCurrentYear(auth, id);
  return year;
}

export async function deleteYear(auth: SchoolAuthContext, id: string) {
  const yid = new Types.ObjectId(id);
  if (await Student.exists({ schoolId: auth.schoolOid, academicYearId: yid })) {
    throw conflict("This academic year has students and cannot be deleted");
  }
  const year = await AcademicYear.findOneAndDelete({ _id: yid, schoolId: auth.schoolOid }).lean();
  if (!year) throw notFound("Academic year");
  audit(auth, "academic_year.delete", { entityType: "AcademicYear", entityId: id, metadata: { name: year.name } });
}

/* ---------------- Classes & sections ---------------- */

export const classSchema = z.object({
  name: z.string().trim().min(1).max(40),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
  sections: z.array(z.string().trim().min(1).max(10)).max(26).optional(),
});

export const DEFAULT_CLASSES = ["Nursery", "LKG", "UKG", ...Array.from({ length: 10 }, (_, i) => `${ordinal(i + 1)} Class`)];
function ordinal(n: number) {
  return n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
}

/** Classes with their sections and active student counts (current year). */
export async function listClasses(auth: SchoolAuthContext, opts: { scoped?: boolean } = {}) {
  const [classes, sections] = await Promise.all([
    SchoolClass.find({ schoolId: auth.schoolOid }).sort({ displayOrder: 1, name: 1 }).lean(),
    Section.find({ schoolId: auth.schoolOid }).sort({ name: 1 }).lean(),
  ]);
  const school = await School.findById(auth.schoolOid).select("currentAcademicYearId").lean();
  const counts = school?.currentAcademicYearId
    ? await Student.aggregate<{ _id: Types.ObjectId; n: number }>([
        { $match: { schoolId: auth.schoolOid, academicYearId: school.currentAcademicYearId, status: "active" } },
        { $group: { _id: "$sectionId", n: { $sum: 1 } } },
      ])
    : [];
  const countMap = new Map(counts.map((c) => [String(c._id), c.n]));

  let allowedSections: Set<string> | null = null;
  if (opts.scoped && auth.role === "teacher") {
    const scope = await getTeacherScope(auth);
    allowedSections = new Set(scope.map((s) => s.sectionId));
  }

  return classes
    .map((c) => {
      const secs = sections
        .filter((s) => String(s.classId) === String(c._id))
        .filter((s) => !allowedSections || allowedSections.has(String(s._id)))
        .map((s) => ({ ...s, studentCount: countMap.get(String(s._id)) ?? 0 }));
      return { ...c, sections: secs, studentCount: secs.reduce((a, s) => a + s.studentCount, 0) };
    })
    .filter((c) => !allowedSections || c.sections.length > 0);
}

export async function createClass(auth: SchoolAuthContext, input: z.infer<typeof classSchema>) {
  const count = await SchoolClass.countDocuments({ schoolId: auth.schoolOid });
  const cls = await SchoolClass.create({ schoolId: auth.schoolOid, name: input.name, displayOrder: input.displayOrder ?? count + 1 });
  const names = [...new Set((input.sections ?? []).map((s) => s.toUpperCase()))];
  if (names.length) await Section.insertMany(names.map((name) => ({ schoolId: auth.schoolOid, classId: cls._id, name })));
  audit(auth, "class.create", { entityType: "Class", entityId: cls._id, metadata: { name: input.name, sections: names } });
  return cls.toObject();
}

/** One-click setup of Nursery … 10th Class with the given sections. */
export async function createDefaultClasses(auth: SchoolAuthContext, sections: string[]) {
  const existing = new Set((await SchoolClass.find({ schoolId: auth.schoolOid }).select("name").lean()).map((c) => c.name));
  let created = 0;
  for (const [i, name] of DEFAULT_CLASSES.entries()) {
    if (existing.has(name)) continue;
    await createClass(auth, { name, displayOrder: i + 1, sections });
    created++;
  }
  return { created };
}

export async function updateClass(auth: SchoolAuthContext, id: string, input: Partial<z.infer<typeof classSchema>> & { isActive?: boolean }) {
  const rest = { ...input };
  delete rest.sections;
  const cls = await SchoolClass.findOneAndUpdate({ _id: id, schoolId: auth.schoolOid }, rest, { returnDocument: "after", runValidators: true }).lean();
  if (!cls) throw notFound("Class");
  audit(auth, "class.update", { entityType: "Class", entityId: id, metadata: rest });
  return cls;
}

export async function deleteClass(auth: SchoolAuthContext, id: string) {
  const cid = new Types.ObjectId(id);
  if (await Student.exists({ schoolId: auth.schoolOid, classId: cid })) throw conflict("Move or remove the students in this class first");
  if (await DailyAssignment.exists({ schoolId: auth.schoolOid, classId: cid })) {
    throw conflict("This class has daily work history. Mark it inactive instead of deleting.");
  }
  const cls = await SchoolClass.findOneAndDelete({ _id: cid, schoolId: auth.schoolOid }).lean();
  if (!cls) throw notFound("Class");
  await Section.deleteMany({ schoolId: auth.schoolOid, classId: cid });
  await TeacherAssignment.deleteMany({ schoolId: auth.schoolOid, classId: cid });
  audit(auth, "class.delete", { entityType: "Class", entityId: id, metadata: { name: cls.name } });
}

export const sectionSchema = z.object({
  classId: objectId,
  name: z.string().trim().min(1).max(10),
  classTeacherId: objectId.optional().nullable(),
});

export async function createSection(auth: SchoolAuthContext, input: z.infer<typeof sectionSchema>) {
  if (!(await SchoolClass.exists({ _id: input.classId, schoolId: auth.schoolOid }))) throw notFound("Class");
  const sec = await Section.create({ ...input, schoolId: auth.schoolOid });
  audit(auth, "section.create", { entityType: "Section", entityId: sec._id, metadata: { name: input.name } });
  return sec.toObject();
}

export async function updateSection(auth: SchoolAuthContext, id: string, input: { name?: string; classTeacherId?: string | null; isActive?: boolean }) {
  let teacherName: string | null = null;
  if (input.classTeacherId) {
    const t = await Teacher.findOne({ _id: input.classTeacherId, schoolId: auth.schoolOid, isActive: true }).select("name").lean();
    if (!t) throw badRequest("Choose an active teacher from your school");
    teacherName = t.name;
  }
  const sec = await Section.findOneAndUpdate({ _id: id, schoolId: auth.schoolOid }, input, { returnDocument: "after", runValidators: true }).lean();
  if (!sec) throw notFound("Section");
  if (input.classTeacherId !== undefined) {
    audit(auth, input.classTeacherId ? "section.assign_class_teacher" : "section.unassign_class_teacher", {
      entityType: "Section",
      entityId: id,
      metadata: { section: sec.name, teacher: teacherName },
    });
  } else {
    audit(auth, "section.update", { entityType: "Section", entityId: id, metadata: { fields: Object.keys(input) } });
  }
  return sec;
}

export async function deleteSection(auth: SchoolAuthContext, id: string) {
  const sid = new Types.ObjectId(id);
  if (await Student.exists({ schoolId: auth.schoolOid, sectionId: sid })) throw conflict("Move or remove the students in this section first");
  if (await DailyAssignment.exists({ schoolId: auth.schoolOid, sectionIds: sid })) {
    throw conflict("This section has daily work history. Mark it inactive instead.");
  }
  const sec = await Section.findOneAndDelete({ _id: sid, schoolId: auth.schoolOid }).lean();
  if (!sec) throw notFound("Section");
  await TeacherAssignment.deleteMany({ schoolId: auth.schoolOid, sectionId: sid });
  audit(auth, "section.delete", { entityType: "Section", entityId: id, metadata: { name: sec.name } });
}

/* ---------------- Subjects ---------------- */

export const subjectSchema = z.object({
  name: z.string().trim().min(1).max(60),
  code: z.string().trim().max(12).optional(),
  isActive: z.boolean().optional(),
});

export const DEFAULT_SUBJECTS = ["Telugu", "English", "Hindi", "Mathematics", "Science", "Social Studies", "EVS", "Computers", "General Knowledge", "Drawing"];

export async function listSubjects(auth: SchoolAuthContext) {
  return Subject.find({ schoolId: auth.schoolOid }).sort({ name: 1 }).lean();
}

export async function createSubject(auth: SchoolAuthContext, input: z.infer<typeof subjectSchema>) {
  const s = await Subject.create({ ...input, schoolId: auth.schoolOid });
  audit(auth, "subject.create", { entityType: "Subject", entityId: s._id, metadata: { name: input.name } });
  return s.toObject();
}

export async function createDefaultSubjects(auth: SchoolAuthContext) {
  const existing = new Set((await Subject.find({ schoolId: auth.schoolOid }).select("name").lean()).map((s) => s.name.toLowerCase()));
  const toCreate = DEFAULT_SUBJECTS.filter((n) => !existing.has(n.toLowerCase()));
  if (toCreate.length) await Subject.insertMany(toCreate.map((name) => ({ schoolId: auth.schoolOid, name })));
  return { created: toCreate.length };
}

export async function updateSubject(auth: SchoolAuthContext, id: string, input: Partial<z.infer<typeof subjectSchema>>) {
  const s = await Subject.findOneAndUpdate({ _id: id, schoolId: auth.schoolOid }, input, { returnDocument: "after", runValidators: true }).lean();
  if (!s) throw notFound("Subject");
  return s;
}

export async function deleteSubject(auth: SchoolAuthContext, id: string) {
  const sid = new Types.ObjectId(id);
  if (await DailyAssignment.exists({ schoolId: auth.schoolOid, "subjects.subjectId": sid })) {
    throw conflict("This subject is used in daily work history. Mark it inactive instead.");
  }
  const s = await Subject.findOneAndDelete({ _id: sid, schoolId: auth.schoolOid }).lean();
  if (!s) throw notFound("Subject");
  await TeacherAssignment.deleteMany({ schoolId: auth.schoolOid, subjectId: sid });
  audit(auth, "subject.delete", { entityType: "Subject", entityId: id, metadata: { name: s.name } });
}

export function assertValidId(id: string) {
  if (!/^[a-f0-9]{24}$/i.test(id)) throw badRequest("Invalid id");
}
