import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { deleteGuardian, guardianSchema, updateGuardian } from "@/server/services/student.service";

type P = { id: string };

export const PATCH = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return updateGuardian(auth, params.id, await parseBody(req, guardianSchema.partial()));
});

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteGuardian(auth, params.id);
  return { ok: true };
});
