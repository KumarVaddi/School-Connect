import { api, parseBody } from "@/server/http/handler";
import { registerSchool, registerSchoolSchema } from "@/server/services/auth.service";

export const POST = api({ public: true, perMinute: 5 }, async ({ req, ip }) => {
  return registerSchool(await parseBody(req, registerSchoolSchema), ip);
});
