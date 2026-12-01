import { parseBody, schoolApi } from "@/server/http/handler";
import { createYear, listYears, yearSchema } from "@/server/services/academic.service";

export const GET = schoolApi(["school_admin", "teacher"], async ({ auth }) => listYears(auth));
export const POST = schoolApi(["school_admin"], async ({ req, auth }) => createYear(auth, await parseBody(req, yearSchema)));
