import { NextResponse } from "next/server";
import { schoolApi } from "@/server/http/handler";
import { badRequest } from "@/server/http/errors";
import { buildImportTemplate, importStudents } from "@/server/services/studentImport.service";

/** Download the Excel template (includes this school's classes & sections). */
export const GET = schoolApi(["school_admin", "teacher"], async ({ auth }) => {
  const buf = await buildImportTemplate(auth);
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="student-import-template.xlsx"',
    },
  });
});

/** multipart/form-data: file=<xlsx>, dryRun=true|false */
export const POST = schoolApi(
  ["school_admin", "teacher"],
  async ({ req, auth }) => {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw badRequest("Choose an Excel file");
    return importStudents(auth, file, form.get("dryRun") === "true");
  },
  { perMinute: 10 },
);
