import { z } from "zod";
import { Types } from "mongoose";
import { AcademicYear, School } from "../models";
import { badRequest, notFound } from "../http/errors";
import { normalizeIndianMobile } from "../utils/phone";
import { providerStatus } from "../notifications/providers";
import { saveUpload, storage } from "../storage";
import { audit } from "./audit.service";
import type { SchoolAuthContext } from "../http/handler";

export async function getSchoolProfile(auth: SchoolAuthContext) {
  const school = await School.findById(auth.schoolOid).lean();
  if (!school) throw notFound("School");
  return { ...school, providers: providerStatus() };
}

export const updateSchoolSchema = z.object({
  name: z.string().trim().min(3).max(160).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  phone: z.string().trim().optional(),
  contactPerson: z.string().trim().max(120).optional(),
  address: z
    .object({
      line1: z.string().trim().max(200).optional(),
      city: z.string().trim().max(80).optional(),
      state: z.string().trim().max(80).optional(),
      pincode: z.string().trim().regex(/^(\d{6})?$/, "Pincode must be 6 digits").optional(),
    })
    .optional(),
  settings: z
    .object({
      messageSignature: z.string().trim().max(60).optional(),
      sms: z
        .object({
          enabled: z.boolean().optional(),
          senderId: z.string().trim().regex(/^([A-Z]{6})?$/, "DLT Sender ID must be 6 capital letters").optional(),
          dltEntityId: z.string().trim().regex(/^(\d{10,25})?$/, "DLT Entity ID must be numeric").optional(),
        })
        .optional(),
      whatsapp: z.object({ enabled: z.boolean().optional() }).optional(),
    })
    .optional(),
});

export async function updateSchoolProfile(auth: SchoolAuthContext, input: z.infer<typeof updateSchoolSchema>, ip: string) {
  const school = await School.findById(auth.schoolOid);
  if (!school) throw notFound("School");
  if (input.phone !== undefined) {
    const p = normalizeIndianMobile(input.phone);
    if (!p) throw badRequest("Enter a valid 10-digit mobile number");
    school.phone = p;
  }
  if (input.name) school.name = input.name;
  if (input.email) school.email = input.email;
  if (input.contactPerson !== undefined) school.contactPerson = input.contactPerson;
  if (input.address) school.set("address", { ...school.toObject().address, ...input.address });
  if (input.settings) {
    const s = input.settings;
    if (s.messageSignature !== undefined) school.set("settings.messageSignature", s.messageSignature);
    if (s.sms) for (const [k, v] of Object.entries(s.sms)) if (v !== undefined) school.set(`settings.sms.${k}`, v);
    if (s.whatsapp?.enabled !== undefined) school.set("settings.whatsapp.enabled", s.whatsapp.enabled);
  }
  await school.save();
  audit(auth, "school.update", { entityType: "School", entityId: auth.schoolId, metadata: { fields: Object.keys(input) }, ip });
  return school.toObject();
}

export async function uploadLogo(auth: SchoolAuthContext, file: File) {
  const stored = await saveUpload(auth.schoolId, file, ["png", "jpg", "jpeg", "webp"]);
  const school = await School.findById(auth.schoolOid);
  if (!school) throw notFound("School");
  const old = school.logoKey;
  school.logoKey = stored.key;
  await school.save();
  if (old) storage().delete(old).catch(() => {});
  audit(auth, "school.logo_update");
  return { logoKey: stored.key };
}

/** The academic year new students and daily work are attached to. */
export async function getCurrentYear(schoolOid: Types.ObjectId) {
  const school = await School.findById(schoolOid).select("currentAcademicYearId").lean();
  const year = school?.currentAcademicYearId
    ? await AcademicYear.findOne({ _id: school.currentAcademicYearId, schoolId: schoolOid }).lean()
    : await AcademicYear.findOne({ schoolId: schoolOid, isCurrent: true }).lean();
  if (!year) throw badRequest("Set up the current academic year first (Academics → Academic Years)");
  return year;
}
