import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/server/config/env";
import { connectDB } from "@/server/db/connect";
import { applyReceipt } from "@/server/notifications/receipts";

/** Meta webhook verification handshake. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  if (
    sp.get("hub.mode") === "subscribe" &&
    env.whatsapp.webhookVerifyToken &&
    sp.get("hub.verify_token") === env.whatsapp.webhookVerifyToken
  ) {
    return new NextResponse(sp.get("hub.challenge") ?? "", { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

function validSignature(raw: string, header: string | null): boolean {
  if (!env.whatsapp.appSecret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", env.whatsapp.appSecret).update(raw).digest("hex");
  const a = Buffer.from(header.slice(7), "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

interface StatusEvent {
  id: string;
  status: string;
  timestamp?: string;
  errors?: Array<{ code?: number; title?: string; message?: string }>;
}

/** Delivery receipts (sent / delivered / read / failed) from the WhatsApp Cloud API. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }
  let body: { entry?: Array<{ changes?: Array<{ value?: { statuses?: StatusEvent[] } }> }> };
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }
  await connectDB();
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const s of change.value?.statuses ?? []) {
        if (!["sent", "delivered", "read", "failed"].includes(s.status)) continue;
        const at = s.timestamp ? new Date(Number(s.timestamp) * 1000) : new Date();
        const err = s.errors?.[0];
        await applyReceipt(s.id, s.status as "sent", at, err ? `${err.title ?? err.message} (code ${err.code})` : undefined);
      }
    }
  }
  // Always 200 quickly so Meta does not retry already-processed events.
  return NextResponse.json({ ok: true });
}
