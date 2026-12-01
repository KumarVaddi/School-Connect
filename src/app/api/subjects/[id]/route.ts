import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId, deleteSubject, subjectSchema, updateSubject } from "@/server/services/academic.service";

type P = { id: string };

export const PATCH = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return updateSubject(auth, params.id, await parseBody(req, subjectSchema.partial()));
});

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteSubject(auth, params.id);
  return { ok: true };
});
