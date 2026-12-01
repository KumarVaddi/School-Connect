import { parseBody, schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { dailyWorkSchema, deleteDailyWork, getDailyWork, updateDailyWork } from "@/server/services/dailyWork.service";

type P = { id: string };

export const GET = schoolApi<P>(["school_admin", "teacher"], async ({ auth, params }) => {
  assertValidId(params.id);
  return getDailyWork(auth, params.id);
});

export const PUT = schoolApi<P>(["school_admin", "teacher"], async ({ req, auth, params, ip }) => {
  assertValidId(params.id);
  return updateDailyWork(auth, params.id, await parseBody(req, dailyWorkSchema), ip);
});

export const DELETE = schoolApi<P>(["school_admin", "teacher"], async ({ auth, params, ip }) => {
  assertValidId(params.id);
  await deleteDailyWork(auth, params.id, ip);
  return { ok: true };
});
