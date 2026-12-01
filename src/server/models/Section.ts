import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

const SectionSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    classId: { type: ObjectId, ref: "Class", required: true },
    name: { type: String, required: true, trim: true, uppercase: true, maxlength: 10 },
    classTeacherId: { type: ObjectId, ref: "Teacher" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
SectionSchema.index({ schoolId: 1, classId: 1, name: 1 }, { unique: true });
SectionSchema.plugin(tenantPlugin);

export const Section = defineModel("Section", SectionSchema);
