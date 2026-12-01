import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

export const STUDENT_STATUSES = ["active", "inactive", "transferred", "alumni"] as const;

const StudentSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    academicYearId: { type: ObjectId, ref: "AcademicYear", required: true },
    classId: { type: ObjectId, ref: "Class", required: true },
    sectionId: { type: ObjectId, ref: "Section", required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    admissionNo: { type: String, required: true, trim: true, maxlength: 30 },
    rollNo: { type: String, trim: true, maxlength: 10 },
    dateOfBirth: Date,
    gender: { type: String, enum: ["male", "female", "other"] },
    address: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: STUDENT_STATUSES, default: "active" },
  },
  { timestamps: true },
);
StudentSchema.index({ schoolId: 1, admissionNo: 1 }, { unique: true });
StudentSchema.index({ schoolId: 1, academicYearId: 1, classId: 1, sectionId: 1, status: 1 });
StudentSchema.index({ schoolId: 1, name: 1 });
StudentSchema.plugin(tenantPlugin);

export const Student = defineModel("Student", StudentSchema);
