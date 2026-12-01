import { z } from "zod";
import { parseBody, parseQuery, schoolApi } from "@/server/http/handler";
import { createDailyWork, dailyWorkSchema, listDailyWork, listDailyWorkQuery } from "@/server/services/dailyWork.service";
import { parsePagination } from "@/server/utils/common";

export const GET = schoolApi(["school_admin", "teacher"], async ({ req, auth }) =>
  listDailyWork(auth, parseQuery(req, listDailyWorkQuery), parsePagination(req.nextUrl.searchParams)),
);

/** Body = daily work + optional `publish: true` to save and send in one step. */
export const POST = schoolApi(["school_admin", "teacher"], async ({ req, auth, ip }) => {
  const body = await parseBody(req, dailyWorkSchema.extend({ publish: z.boolean().optional() }));
  const { publish, ...input } = body;
  return createDailyWork(auth, input, ip, Boolean(publish));
});
