import { parseBody, schoolApi } from "@/server/http/handler";
import { createTeacher, createTeacherSchema, listTeachers } from "@/server/services/teacher.service";

export const GET = schoolApi(["school_admin"], async ({ req, auth }) => listTeachers(auth, req.nextUrl.searchParams.get("q") ?? undefined));
export const POST = schoolApi(["school_admin"], async ({ req, auth }) => createTeacher(auth, await parseBody(req, createTeacherSchema)));
