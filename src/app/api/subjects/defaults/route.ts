import { schoolApi } from "@/server/http/handler";
import { createDefaultSubjects } from "@/server/services/academic.service";

export const POST = schoolApi(["school_admin"], async ({ auth }) => createDefaultSubjects(auth));
