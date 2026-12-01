import { z } from "zod";
import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId, deleteSection, updateSection } from "@/server/services/academic.service";

type P = { id: string };
const patch = z.object({
  name: z.string().trim().min(1).max(10).optional(),
  classTeacherId: z.string().regex(/^[a-f0-9]{24}$/i).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const PATCH = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return updateSection(auth, params.id, await parseBody(req, patch));
});

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteSection(auth, params.id);
  return { ok: true };
});
