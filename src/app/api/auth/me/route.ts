import { api } from "@/server/http/handler";
import { getMe } from "@/server/services/auth.service";

export const GET = api({}, async ({ auth }) => getMe(auth));
