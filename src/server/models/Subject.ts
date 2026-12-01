import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

const SubjectSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    code: { type: String, trim: true, uppercase: true, maxlength: 12 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
SubjectSchema.index({ schoolId: 1, name: 1 }, { unique: true });
SubjectSchema.plugin(tenantPlugin);

export const Subject = defineModel("Subject", SubjectSchema);
