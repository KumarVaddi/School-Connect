import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { addGuardian, guardianSchema } from "@/server/services/student.service";

type P = { id: string };

export const POST = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return addGuardian(auth, params.id, await parseBody(req, guardianSchema));
});
