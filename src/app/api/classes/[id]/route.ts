import { z } from "zod";
import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId, deleteClass, updateClass } from "@/server/services/academic.service";

type P = { id: string };
const patch = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  displayOrder: z.coerce.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
});

export const PATCH = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return updateClass(auth, params.id, await parseBody(req, patch));
});

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteClass(auth, params.id);
  return { ok: true };
});
