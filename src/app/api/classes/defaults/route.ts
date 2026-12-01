import { z } from "zod";
import { parseBody, schoolApi } from "@/server/http/handler";
import { createDefaultClasses } from "@/server/services/academic.service";

const body = z.object({ sections: z.array(z.string().trim().min(1).max(10)).min(1).max(10).default(["A"]) });

export const POST = schoolApi(["school_admin"], async ({ req, auth }) => {
  const { sections } = await parseBody(req, body);
  return createDefaultClasses(auth, sections);
});
