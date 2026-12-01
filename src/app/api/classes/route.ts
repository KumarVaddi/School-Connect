import { parseBody, schoolApi } from "@/server/http/handler";
import { classSchema, createClass, listClasses } from "@/server/services/academic.service";

/** ?scoped=true limits a teacher to their assigned sections. */
export const GET = schoolApi(["school_admin", "teacher"], async ({ req, auth }) =>
  listClasses(auth, { scoped: req.nextUrl.searchParams.get("scoped") === "true" }),
);
export const POST = schoolApi(["school_admin"], async ({ req, auth }) => createClass(auth, await parseBody(req, classSchema)));
