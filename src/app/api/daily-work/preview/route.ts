import { parseBody, schoolApi } from "@/server/http/handler";
import { dailyWorkSchema, previewDailyWork } from "@/server/services/dailyWork.service";

export const POST = schoolApi(["school_admin", "teacher"], async ({ req, auth }) => previewDailyWork(auth, await parseBody(req, dailyWorkSchema)));
