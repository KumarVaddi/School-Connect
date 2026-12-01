import { parseBody, schoolApi } from "@/server/http/handler";
import { resendFailed, resendSchema } from "@/server/services/notification.service";

export const POST = schoolApi(["school_admin"], async ({ req, auth, ip }) => resendFailed(auth, await parseBody(req, resendSchema), ip), {
  perMinute: 20,
});
