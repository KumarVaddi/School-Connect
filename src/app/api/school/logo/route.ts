import { NextResponse } from "next/server";
import { schoolApi } from "@/server/http/handler";
import { badRequest } from "@/server/http/errors";
import { uploadLogo } from "@/server/services/school.service";
import { School } from "@/server/models";
import { mimeForKey, storage } from "@/server/storage";

export const POST = schoolApi(["school_admin"], async ({ req, auth }) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw badRequest("Choose an image");
  return uploadLogo(auth, file);
}, { perMinute: 10 });

export const GET = schoolApi(["school_admin", "teacher"], async ({ auth }) => {
  const school = await School.findById(auth.schoolOid).select("logoKey").lean();
  const data = school?.logoKey ? await storage().get(school.logoKey) : null;
  if (!data || !school?.logoKey) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(data), {
    headers: { "Content-Type": mimeForKey(school.logoKey), "Cache-Control": "private, max-age=300" },
  });
});
