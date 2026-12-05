import { api } from "@/server/http/handler";
import { resetSchoolAdminPassword } from "@/server/services/platform.service";
import { assertValidId } from "@/server/services/academic.service";

type P = { id: string; userId: string };

export const POST = api<P>({ roles: ["super_admin"] }, async ({ params, auth, ip }) => {
  assertValidId(params.id);
  assertValidId(params.userId);
  return resetSchoolAdminPassword(auth, params.id, params.userId, ip);
});
