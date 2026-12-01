import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { preferenceSchema, setPreference } from "@/server/services/student.service";

type P = { id: string };

/** Record consent / opt-out and channel preferences for a guardian. */
export const PUT = schoolApi<P>(["school_admin"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return setPreference(auth, params.id, await parseBody(req, preferenceSchema));
});
