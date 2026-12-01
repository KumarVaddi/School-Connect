import { parseBody, schoolApi } from "@/server/http/handler";
import { assignmentSchema, createAssignments } from "@/server/services/teacher.service";

export const POST = schoolApi(["school_admin"], async ({ req, auth }) => createAssignments(auth, await parseBody(req, assignmentSchema)));
