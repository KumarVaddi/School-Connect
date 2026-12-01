import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

/** Teacher profile. Login credentials live on the linked SchoolUser (role "teacher"). */
const TeacherSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    userId: { type: ObjectId, ref: "SchoolUser", required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    employeeId: { type: String, trim: true, maxlength: 30 },
    phone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    qualification: { type: String, trim: true, maxlength: 120 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
TeacherSchema.index({ schoolId: 1, userId: 1 }, { unique: true });
TeacherSchema.index({ schoolId: 1, name: 1 });
TeacherSchema.plugin(tenantPlugin);

export const Teacher = defineModel("Teacher", TeacherSchema);
