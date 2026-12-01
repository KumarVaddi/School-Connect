import { parseBody, schoolApi } from "@/server/http/handler";
import { createSubject, listSubjects, subjectSchema } from "@/server/services/academic.service";

export const GET = schoolApi(["school_admin", "teacher"], async ({ auth }) => listSubjects(auth));
export const POST = schoolApi(["school_admin"], async ({ req, auth }) => createSubject(auth, await parseBody(req, subjectSchema)));
