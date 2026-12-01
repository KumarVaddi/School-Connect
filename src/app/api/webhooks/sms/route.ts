import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/server/config/env";
import { connectDB } from "@/server/db/connect";
import { applyReceipt } from "@/server/notifications/receipts";

const DELIVERED = new Set(["delivered", "delivrd", "success"]);
const FAILED = new Set(["failed", "undeliv", "undelivered", "rejectd", "rejected", "expired", "dnd"]);

function tokenOk(given: string | null) {
  if (!env.smsWebhookToken || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(env.smsWebhookToken);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * SMS delivery reports (DLR). Configure your gateway to POST JSON
 * { id, status, reason? } (or an array of them) to
 * /api/webhooks/sms?token=<SMS_WEBHOOK_TOKEN>. Adapt field names to your vendor.
 */
export async function POST(req: NextRequest) {
  if (!tokenOk(req.nextUrl.searchParams.get("token"))) return new NextResponse("Forbidden", { status: 403 });
  const body = await req.json().catch(() => null);
  const events = (Array.isArray(body) ? body : [body]).filter(Boolean) as Array<Record<string, unknown>>;
  await connectDB();
  let updated = 0;
  for (const e of events) {
    const id = String(e.id ?? e.messageId ?? e.request_id ?? "");
    const st = String(e.status ?? "").toLowerCase();
    if (!id) continue;
    if (DELIVERED.has(st)) updated += await applyReceipt(id, "delivered", new Date());
    else if (FAILED.has(st)) updated += await applyReceipt(id, "failed", new Date(), String(e.reason ?? e.description ?? st.toUpperCase()));
  }
  return NextResponse.json({ ok: true, updated });
}
