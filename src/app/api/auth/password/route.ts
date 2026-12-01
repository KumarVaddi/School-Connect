import { api, parseBody } from "@/server/http/handler";
import { changePassword, changePasswordSchema } from "@/server/services/auth.service";

export const POST = api({ perMinute: 10 }, async ({ req, auth }) => {
  await changePassword(auth, await parseBody(req, changePasswordSchema));
  return { ok: true };
});
