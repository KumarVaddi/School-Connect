import { Types } from "mongoose";
import { NotificationTemplate, type Channel } from "../models";

/**
 * Supported placeholders:
 *  {{parentName}} {{studentName}} {{className}} {{sectionName}} {{date}}
 *  {{workLabel}} {{workList}} {{workListInline}} {{schoolName}}
 */
export type TemplateVars = Record<string, string>;

export const DEFAULT_TEMPLATES: Array<{
  channel: Channel;
  name: string;
  body: string;
  paramOrder: string[];
  whatsappTemplateName?: string;
}> = [
  {
    channel: "sms",
    name: "Daily work (SMS)",
    body:
      "Dear Parent,\nToday's {{workLabel}} for {{className}} - Section {{sectionName}} ({{date}}):\n{{workList}}\nRegards,\n{{schoolName}}.",
    paramOrder: ["workLabel", "className", "sectionName", "date", "workList", "schoolName"],
  },
  {
    channel: "whatsapp",
    name: "Daily work (WhatsApp)",
    body:
      "Dear Parent,\nToday's {{workLabel}} for {{className}} - Section {{sectionName}} ({{date}}):\n{{workList}}\nRegards,\n{{schoolName}}.",
    // WhatsApp template params cannot contain new lines, so the inline list is used.
    paramOrder: ["workLabel", "className", "sectionName", "date", "workListInline", "schoolName"],
    whatsappTemplateName: "daily_work_update",
  },
];

export function render(body: string, vars: TemplateVars): string {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => vars[k] ?? "");
}

export function buildParams(order: string[], vars: TemplateVars): string[] {
  return order.map((k) => vars[k] ?? "");
}

interface WorkLine {
  subjectName: string;
  workType: string;
  description: string;
}

export function workVars(lines: WorkLine[], attachmentLinks: string[]): Pick<TemplateVars, "workLabel" | "workList" | "workListInline"> {
  const types = new Set(lines.map((l) => l.workType));
  const workLabel = types.size > 1 ? "homework & classwork" : types.has("classwork") ? "classwork" : "homework";
  const fmt = (l: WorkLine) => {
    const tag = types.size > 1 && l.workType === "classwork" ? " (Classwork)" : "";
    const d = l.description.trim().replace(/\s+/g, " ");
    return `${l.subjectName}${tag}: ${/[.!?]$/.test(d) ? d : d + "."}`;
  };
  const items = lines.map(fmt);
  if (attachmentLinks.length) items.push(`Attachments: ${attachmentLinks.join(" ")}`);
  return { workLabel, workList: items.join("\n"), workListInline: items.join(" | ") };
}

/** School template for the channel, falling back to the platform default. */
export async function resolveTemplate(schoolId: Types.ObjectId, channel: Channel) {
  const rows = await NotificationTemplate.find({
    schoolId: { $in: [schoolId, null] },
    channel,
    purpose: "daily_work",
    isActive: true,
  })
    .sort({ isDefault: -1, updatedAt: -1 })
    .lean();
  const own = rows.find((r) => r.schoolId && String(r.schoolId) === String(schoolId) && r.isDefault) ?? rows.find((r) => r.schoolId);
  const platform = rows.find((r) => !r.schoolId);
  const t = own ?? platform;
  if (t) return t;
  const d = DEFAULT_TEMPLATES.find((x) => x.channel === channel)!;
  return { _id: undefined, ...d, dltTemplateId: undefined, whatsappLanguage: "en" };
}
