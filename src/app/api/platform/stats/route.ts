import { api } from "@/server/http/handler";
import { platformStats } from "@/server/services/platform.service";

export const GET = api({ roles: ["super_admin"] }, async () => platformStats());
