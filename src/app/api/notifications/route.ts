import { parseQuery, schoolApi } from "@/server/http/handler";
import { historyQuery, listHistory } from "@/server/services/notification.service";
import { parsePagination } from "@/server/utils/common";

export const GET = schoolApi(["school_admin"], async ({ req, auth }) =>
  listHistory(auth, parseQuery(req, historyQuery), parsePagination(req.nextUrl.searchParams)),
);
