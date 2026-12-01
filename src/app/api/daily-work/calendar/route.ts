import { schoolApi } from "@/server/http/handler";
import { calendar } from "@/server/services/dailyWork.service";
import { isObjectId } from "@/server/utils/common";

export const GET = schoolApi(["school_admin", "teacher"], async ({ req, auth }) => {
  const sp = req.nextUrl.searchParams;
  const classId = sp.get("classId");
  const sectionId = sp.get("sectionId");
  return calendar(auth, sp.get("month") ?? "", isObjectId(classId) ? classId : undefined, isObjectId(sectionId) ? sectionId : undefined);
});
