import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";
import { AssignmentSubjectSchema, AttachmentSchema } from "./AssignmentSubject";

export const ASSIGNMENT_STATUSES = ["draft", "published"] as const;
export const CHANNELS = ["sms", "whatsapp"] as const;
export type Channel = (typeof CHANNELS)[number];

const DailyAssignmentSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    academicYearId: { type: ObjectId, ref: "AcademicYear", required: true },
    /** Calendar date in the school's timezone, "YYYY-MM-DD". */
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    classId: { type: ObjectId, ref: "Class", required: true },
    sectionIds: {
      type: [{ type: ObjectId, ref: "Section" }],
      validate: [(v: unknown[]) => v.length > 0, "At least one section is required"],
    },
    title: { type: String, trim: true, maxlength: 120 },
    subjects: {
      type: [AssignmentSubjectSchema],
      validate: [(v: unknown[]) => v.length > 0, "At least one subject is required"],
    },
    /** General attachments not tied to a single subject. */
    attachments: { type: [AttachmentSchema], default: [] },
    channels: { type: [{ type: String, enum: CHANNELS }], default: ["sms"] },
    status: { type: String, enum: ASSIGNMENT_STATUSES, default: "draft" },
    createdBy: { type: ObjectId, ref: "SchoolUser", required: true },
    createdByName: String,
    updatedBy: { type: ObjectId, ref: "SchoolUser" },
    publishedBy: { type: ObjectId, ref: "SchoolUser" },
    publishedAt: Date,
  },
  { timestamps: true },
);
DailyAssignmentSchema.index({ schoolId: 1, date: -1, classId: 1 });
DailyAssignmentSchema.index({ schoolId: 1, status: 1, date: -1 });
DailyAssignmentSchema.index({ schoolId: 1, sectionIds: 1, date: -1 });
DailyAssignmentSchema.index({ schoolId: 1, "subjects.subjectId": 1 });
DailyAssignmentSchema.plugin(tenantPlugin);

export const DailyAssignment = defineModel("DailyAssignment", DailyAssignmentSchema);
