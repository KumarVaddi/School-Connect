import { NextResponse } from "next/server";
import { schoolApi } from "@/server/http/handler";
import { forbidden, notFound } from "@/server/http/errors";
import { mimeForKey, storage } from "@/server/storage";

type P = { key: string[] };

/** Authenticated download. A file is only served to users of the school that owns it. */
export const GET = schoolApi<P>(["school_admin", "teacher"], async ({ auth, params, req }) => {
  const key = params.key.join("/");
  if (!key.startsWith(`${auth.schoolId}/`) || key.includes("..")) throw forbidden();
  const data = await storage().get(key);
  if (!data) throw notFound("File");
  const name = req.nextUrl.searchParams.get("name")?.replace(/[^\p{L}\p{N}._ -]/gu, "_") ?? key.split("/").pop();
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": mimeForKey(key),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(name ?? "file")}`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
