import { parseBody, schoolApi } from "@/server/http/handler";
import { createSection, sectionSchema } from "@/server/services/academic.service";

export const POST = schoolApi(["school_admin"], async ({ req, auth }) => createSection(auth, await parseBody(req, sectionSchema)));
