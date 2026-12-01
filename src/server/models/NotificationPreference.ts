import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";

export const CONSENT_STATUSES = ["pending", "granted", "withdrawn"] as const;
export const CONSENT_SOURCES = [
  "admission_form",
  "written",
  "verbal",
  "sms_reply",
  "whatsapp_optin",
  "bulk_import",
  "admin",
] as const;

/**
 * Consent + channel preferences per guardian. Messages are only queued when
 * consentStatus === "granted" and the channel is enabled here.
 */
const NotificationPreferenceSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", required: true },
    guardianId: { type: ObjectId, ref: "Guardian", required: true },
    studentId: { type: ObjectId, ref: "Student", required: true },
    consentStatus: { type: String, enum: CONSENT_STATUSES, default: "pending" },
    consentSource: { type: String, enum: CONSENT_SOURCES },
    consentAt: Date,
    consentRecordedBy: { type: ObjectId, ref: "SchoolUser" },
    withdrawnAt: Date,
    channels: {
      sms: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: true },
    },
    /** Also message the guardian's alternate number. */
    includeAlternatePhone: { type: Boolean, default: false },
  },
  { timestamps: true },
);
NotificationPreferenceSchema.index({ schoolId: 1, guardianId: 1 }, { unique: true });
NotificationPreferenceSchema.index({ schoolId: 1, studentId: 1 });
NotificationPreferenceSchema.plugin(tenantPlugin);

export const NotificationPreference = defineModel("NotificationPreference", NotificationPreferenceSchema);
