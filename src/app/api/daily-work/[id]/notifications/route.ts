import { schoolApi } from "@/server/http/handler";
import { assertValidId } from "@/server/services/academic.service";
import { assignmentNotifications } from "@/server/services/dailyWork.service";

type P = { id: string };

export const GET = schoolApi<P>(["school_admin", "teacher"], async ({ req, auth, params }) => {
  assertValidId(params.id);
  return assignmentNotifications(auth, params.id, req.nextUrl.searchParams.get("status") ?? undefined);
});
