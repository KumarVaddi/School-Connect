import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";

export const SCHOOL_STATUSES = ["pending", "active", "rejected", "suspended", "deactivated"] as const;
export type SchoolStatus = (typeof SCHOOL_STATUSES)[number];

const SchoolSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    /** Short unique slug, e.g. "abc-school-hyd". */
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    contactPerson: { type: String, trim: true, maxlength: 120 },
    /** Applicant's details, prefilled when the super admin creates the first school admin. */
    contactEmail: { type: String, lowercase: true, trim: true },
    contactPhone: { type: String, trim: true },
    address: {
      line1: { type: String, trim: true, maxlength: 200 },
      city: { type: String, trim: true, maxlength: 80 },
      state: { type: String, trim: true, maxlength: 80 },
      pincode: { type: String, trim: true, maxlength: 10 },
    },
    logoKey: String,
    status: { type: String, enum: SCHOOL_STATUSES, default: "pending", index: true },
    statusReason: String,
    currentAcademicYearId: { type: ObjectId, ref: "AcademicYear" },
    settings: {
      timezone: { type: String, default: "Asia/Kolkata" },
      /** Signature at the end of parent messages, e.g. "ABC School". */
      messageSignature: { type: String, trim: true, maxlength: 60 },
      sms: {
        enabled: { type: Boolean, default: false },
        senderId: { type: String, trim: true, maxlength: 6 }, // DLT header
        dltEntityId: { type: String, trim: true, maxlength: 30 },
      },
      whatsapp: {
        enabled: { type: Boolean, default: false },
      },
    },
    approvedAt: Date,
    approvedBy: { type: ObjectId, ref: "PlatformAdmin" },
  },
  { timestamps: true },
);

export const School = defineModel("School", SchoolSchema);
