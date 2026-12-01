import { api, parseQuery } from "@/server/http/handler";
import { listSchools, listSchoolsQuery } from "@/server/services/platform.service";
import { parsePagination } from "@/server/utils/common";

export const GET = api({ roles: ["super_admin"] }, async ({ req }) =>
  listSchools(parseQuery(req, listSchoolsQuery), parsePagination(req.nextUrl.searchParams)),
);
