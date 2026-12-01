import { schoolApi } from "@/server/http/handler";
import { listAuditLogs } from "@/server/services/dashboard.service";
import { parsePagination } from "@/server/utils/common";

export const GET = schoolApi(["school_admin"], async ({ req, auth }) =>
  listAuditLogs(auth, parsePagination(req.nextUrl.searchParams), req.nextUrl.searchParams.get("action") ?? undefined),
);
