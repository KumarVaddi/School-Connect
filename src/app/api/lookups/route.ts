import { schoolApi } from "@/server/http/handler";
import { School } from "@/server/models";
import { listClasses, listSubjects } from "@/server/services/academic.service";
import { getTeacherScope } from "@/server/services/teacher.service";
import { getCurrentYear } from "@/server/services/school.service";
import { providerStatus } from "@/server/notifications/providers";
import { todayIn } from "@/server/utils/common";

/**
 * Everything a form needs in one call: current year, classes with sections,
 * subjects, enabled channels, and (for teachers) what they may post for.
 */
export const GET = schoolApi(["school_admin", "teacher"], async ({ auth }) => {
  const [school, year, classes, subjects, scope] = await Promise.all([
    School.findById(auth.schoolOid).select("name settings").lean(),
    getCurrentYear(auth.schoolOid).catch(() => null),
    listClasses(auth, { scoped: true }),
    listSubjects(auth),
    auth.role === "teacher" ? getTeacherScope(auth) : Promise.resolve(null),
  ]);
  return {
    role: auth.role,
    today: todayIn(school?.settings?.timezone ?? "Asia/Kolkata"),
    currentYear: year ? { _id: year._id, name: year.name } : null,
    classes: classes.map((c) => ({
      _id: c._id,
      name: c.name,
      isActive: c.isActive,
      sections: c.sections.map((s) => ({ _id: s._id, name: s.name, studentCount: s.studentCount, classTeacherId: s.classTeacherId ?? null })),
    })),
    subjects: subjects.filter((s) => s.isActive).map((s) => ({ _id: s._id, name: s.name })),
    teacherScope: scope,
    channels: { sms: Boolean(school?.settings?.sms?.enabled), whatsapp: Boolean(school?.settings?.whatsapp?.enabled) },
    providers: providerStatus(),
  };
});
