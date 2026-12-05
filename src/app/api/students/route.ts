import { parseBody, parseQuery, schoolApi } from "@/server/http/handler";
import { createStudent, createStudentSchema, listStudents, listStudentsQuery } from "@/server/services/student.service";
import { parsePagination } from "@/server/utils/common";

export const GET = schoolApi(["school_admin", "teacher"], async ({ req, auth }) =>
  listStudents(auth, parseQuery(req, listStudentsQuery), parsePagination(req.nextUrl.searchParams)),
);

export const POST = schoolApi(["school_admin", "teacher"], async ({ req, auth }) => createStudent(auth, await parseBody(req, createStudentSchema)));
