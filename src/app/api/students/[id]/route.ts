import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { deleteStudent, getStudent, studentSchema, updateStudent } from "@/server/services/student.service";

type P = { id: string };

export const GET = schoolApi<P>(["school_admin", "teacher"], async ({ auth, params }) => {
  assertValidId(params.id);
  return getStudent(auth, params.id);
});

export const PATCH = schoolApi<P>(["school_admin", "teacher"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return updateStudent(auth, params.id, await parseBody(req, studentSchema.partial()));
});

export const DELETE = schoolApi<P>(["school_admin"], async ({ auth, params }) => {
  assertValidId(params.id);
  await deleteStudent(auth, params.id);
  return { ok: true };
});
