import { schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { deleteAssignment } from "@/server/services/teacher.service";

type P = { id: string };

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteAssignment(auth, params.id);
  return { ok: true };
});
