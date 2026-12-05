import { api, parseBody } from "@/server/http/handler";
import { createAdminSchema, createSchoolAdmin } from "@/server/services/platform.service";
import { assertValidId } from "@/server/services/academic.service";

type P = { id: string };

export const POST = api<P>({ roles: ["super_admin"] }, async ({ req, params, auth, ip }) => {
  assertValidId(params.id);
  return createSchoolAdmin(auth, params.id, await parseBody(req, createAdminSchema), ip);
});
