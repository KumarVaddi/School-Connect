import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

export const RELATIONS = ["father", "mother", "guardian", "other"] as const;
const E164 = /^\+[1-9]\d{7,14}$/;

/** A parent/guardian contact. A student can have several; one is primary. */
const GuardianSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    studentId: { type: ObjectId, ref: "Student", required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    relation: { type: String, enum: RELATIONS, default: "guardian" },
    /** E.164, e.g. +919876543210 (normalised + validated in the service layer). */
    phone: { type: String, required: true, match: E164 },
    alternatePhone: { type: String, match: E164 },
    email: { type: String, lowercase: true, trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { timestamps: true },
);
GuardianSchema.index({ schoolId: 1, studentId: 1 });
GuardianSchema.index({ schoolId: 1, phone: 1 });
GuardianSchema.plugin(tenantPlugin);

export const Guardian = defineModel("Guardian", GuardianSchema);
