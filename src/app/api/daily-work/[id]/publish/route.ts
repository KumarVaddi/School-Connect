import { schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { publishDailyWork } from "@/server/services/dailyWork.service";

type P = { id: string };

/** "Publish & Send Notifications" */
export const POST = schoolApi<P>(
  ["school_admin", "teacher"],
  async ({ auth, params, ip }) => {
    assertValidId(params.id);
    return publishDailyWork(auth, params.id, ip);
  },
  { perMinute: 30 },
);
