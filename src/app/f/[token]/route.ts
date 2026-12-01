import { NextResponse, type NextRequest } from "next/server";
import { verifyFileToken } from "@/server/auth/jwt";
import { mimeForKey, storage } from "@/server/storage";
import { clientIp, rateLimit } from "@/server/security/rateLimit";

/**
 * Public, parent-facing attachment link included in SMS/WhatsApp messages.
 * The token is a signed, expiring JWT naming one file — no login needed,
 * nothing else is accessible with it.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  if (!rateLimit(`file:${clientIp(req)}`, 60, 60_000).ok) return new NextResponse("Too many requests", { status: 429 });
  const { token } = await ctx.params;
  const claims = await verifyFileToken(token);
  if (!claims || !claims.key.startsWith(`${claims.schoolId}/`)) {
    return new NextResponse("This link is invalid or has expired.", { status: 404 });
  }
  const data = await storage().get(claims.key);
  if (!data) return new NextResponse("File not found.", { status: 404 });
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": mimeForKey(claims.key),
      "Content-Disposition": "inline",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
