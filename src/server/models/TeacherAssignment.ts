import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

/**
 * Which teacher teaches which subject in which class-section for a given year.
 * `subjectId = null` means the teacher may post work for every subject of that
 * section (typical for class teachers in primary classes).
 */
const TeacherAssignmentSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    academicYearId: { type: ObjectId, ref: "AcademicYear", required: true },
    teacherId: { type: ObjectId, ref: "Teacher", required: true },
    classId: { type: ObjectId, ref: "Class", required: true },
    sectionId: { type: ObjectId, ref: "Section", required: true },
    subjectId: { type: ObjectId, ref: "Subject", default: null },
  },
  { timestamps: true },
);
TeacherAssignmentSchema.index(
  { schoolId: 1, academicYearId: 1, teacherId: 1, sectionId: 1, subjectId: 1 },
  { unique: true },
);
TeacherAssignmentSchema.index({ schoolId: 1, teacherId: 1 });
TeacherAssignmentSchema.plugin(tenantPlugin);

export const TeacherAssignment = defineModel("TeacherAssignment", TeacherAssignmentSchema);
