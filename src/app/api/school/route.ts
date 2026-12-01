import { parseBody, schoolApi } from "@/server/http/handler";
import { getSchoolProfile, updateSchoolProfile, updateSchoolSchema } from "@/server/services/school.service";

export const GET = schoolApi(["school_admin", "teacher"], async ({ auth }) => getSchoolProfile(auth));

export const PATCH = schoolApi(["school_admin"], async ({ req, auth, ip }) =>
  updateSchoolProfile(auth, await parseBody(req, updateSchoolSchema), ip),
);
