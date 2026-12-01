import { z } from "zod";
import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId, deleteYear, updateYear } from "@/server/services/academic.service";

type P = { id: string };
const patch = z.object({
  name: z.string().regex(/^\d{4}-\d{4}$/).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  isCurrent: z.boolean().optional(),
});

export const PATCH = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return updateYear(auth, params.id, await parseBody(req, patch));
});

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteYear(auth, params.id);
  return { ok: true };
});
