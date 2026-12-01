import { Schema } from "mongoose";
import { defineModel, ObjectId } from "./_define";
import { tenantPlugin } from "../plugins/tenant";
import { CHANNELS } from "./DailyAssignment";

/**
 * Message template. Rows with `schoolId = null` are platform defaults.
 *
 * - body: text with {{placeholders}}; the rendered text is stored on each Notification.
 * - SMS (India): body must match a DLT-approved template; set dltTemplateId.
 * - WhatsApp: business-initiated messages must use a Meta-approved template;
 *   set whatsappTemplateName / whatsappLanguage and paramOrder ({{1}}, {{2}}...).
 */
const NotificationTemplateSchema = new Schema(
  {
    schoolId: { type: ObjectId, ref: "School", default: null },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    purpose: { type: String, enum: ["daily_work"], default: "daily_work" },
    channel: { type: String, enum: CHANNELS, required: true },
    body: { type: String, required: true, maxlength: 2000 },
    dltTemplateId: { type: String, trim: true },
    whatsappTemplateName: { type: String, trim: true },
    whatsappLanguage: { type: String, default: "en" },
    /** Placeholder names mapped, in order, to provider params. */
    paramOrder: { type: [String], default: [] },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
NotificationTemplateSchema.index({ schoolId: 1, channel: 1, purpose: 1, isDefault: 1 });
NotificationTemplateSchema.plugin(tenantPlugin);

export const NotificationTemplate = defineModel("NotificationTemplate", NotificationTemplateSchema);
