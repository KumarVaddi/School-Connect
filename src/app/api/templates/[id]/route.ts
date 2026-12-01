import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { deleteTemplate, saveTemplate, templateSchema } from "@/server/services/notification.service";

type P = { id: string };

export const PUT = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return saveTemplate(auth, params.id, await parseBody(req, templateSchema));
});

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteTemplate(auth, params.id);
  return { ok: true };
});
