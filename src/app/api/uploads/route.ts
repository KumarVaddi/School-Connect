import { schoolApi } from "@/server/http/handler";
import { badRequest } from "@/server/http/errors";
import { saveUpload } from "@/server/storage";

/** Upload one attachment (PDF, image, Word). Returns the stored-file descriptor. */
export const POST = schoolApi(
  ["school_admin", "teacher"],
  async ({ req, auth }) => {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw badRequest("Choose a file");
    return saveUpload(auth.schoolId, file, ["pdf", "png", "jpg", "jpeg", "webp", "doc", "docx"]);
  },
  { perMinute: 30 },
);
