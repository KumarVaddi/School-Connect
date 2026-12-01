import { parseQuery, schoolApi } from "@/server/http/handler";
import { dashboardQuery, schoolDashboard } from "@/server/services/dashboard.service";

export const GET = schoolApi(["school_admin", "teacher"], async ({ req, auth }) => schoolDashboard(auth, parseQuery(req, dashboardQuery)));
