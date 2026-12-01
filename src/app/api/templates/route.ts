import { parseBody, schoolApi } from "@/server/http/handler";
import { listTemplates, saveTemplate, templateSchema } from "@/server/services/notification.service";

export const GET = schoolApi(["school_admin"], async ({ auth }) => listTemplates(auth));
export const POST = schoolApi(["school_admin"], async ({ req, auth }) => saveTemplate(auth, null, await parseBody(req, templateSchema)));
