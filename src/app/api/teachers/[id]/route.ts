import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { updateTeacher, updateTeacherSchema } from "@/server/services/teacher.service";

type P = { id: string };

export const PATCH = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return updateTeacher(auth, params.id, await parseBody(req, updateTeacherSchema));
});
