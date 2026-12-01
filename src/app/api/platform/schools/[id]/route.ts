import { api, parseBody } from "@/server/http/handler";
import { getSchoolForPlatform, setSchoolStatus, setStatusSchema } from "@/server/services/platform.service";
import { assertValidId } from "@/server/services/academic.service";

type P = { id: string };

export const GET = api<P>({ roles: ["super_admin"] }, async ({ params }) => {
  assertValidId(params.id);
  return getSchoolForPlatform(params.id);
});

export const PATCH = api<P>({ roles: ["super_admin"] }, async ({ req, params, auth, ip }) => {
  assertValidId(params.id);
  return setSchoolStatus(auth, params.id, await parseBody(req, setStatusSchema), ip);
});
