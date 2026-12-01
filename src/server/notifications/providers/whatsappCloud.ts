import { env } from "../../config/env";
import { toProviderNumber } from "../../utils/phone";
import type { MessageProvider, OutboundMessage, SendResult } from "./types";

/**
 * Official WhatsApp Business Platform — Cloud API (Meta Graph API).
 *
 * Business-initiated messages (outside the 24h customer-service window) MUST
 * be pre-approved message templates. The template's body params ({{1}}, {{2}}...)
 * are filled from `msg.params`. Template params may not contain new lines,
 * tabs or more than 4 consecutive spaces, so the platform uses an inline
 * work list for WhatsApp.
 *
 * Delivery receipts arrive at /api/webhooks/whatsapp.
 */
export class WhatsAppCloudProvider implements MessageProvider {
  readonly name = "whatsapp-cloud";
  readonly channel = "whatsapp" as const;

  isConfigured() {
    return Boolean(env.whatsapp.phoneNumberId && env.whatsapp.accessToken);
  }

  async send(msg: OutboundMessage): Promise<SendResult> {
    if (!msg.whatsappTemplateName) {
      return { ok: false, provider: this.name, error: "WhatsApp template name not configured", retryable: false };
    }
    const url = `https://graph.facebook.com/${env.whatsapp.graphVersion}/${env.whatsapp.phoneNumberId}/messages`;
    const sanitize = (s: string) => s.replace(/[\n\t]+/g, " ").replace(/ {4,}/g, "   ").slice(0, 1024);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.whatsapp.accessToken}` },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: toProviderNumber(msg.to),
          type: "template",
          biz_opaque_callback_data: msg.reference,
          template: {
            name: msg.whatsappTemplateName,
            language: { code: msg.whatsappLanguage || "en" },
            components: [
              { type: "body", parameters: msg.params.map((p) => ({ type: "text", text: sanitize(p) || "-" })) },
            ],
          },
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await res.json().catch(() => ({}))) as {
        messages?: Array<{ id: string }>;
        error?: { message?: string; code?: number };
      };
      if (!res.ok || !data.messages?.[0]?.id) {
        const code = data.error?.code;
        return {
          ok: false,
          provider: this.name,
          error: `${data.error?.message ?? `HTTP ${res.status}`}${code ? ` (code ${code})` : ""}`,
          // 429 / 5xx / throttling codes (4, 80007, 130429) are transient
          retryable: res.status === 429 || res.status >= 500 || code === 4 || code === 80007 || code === 130429,
        };
      }
      return { ok: true, provider: this.name, providerMessageId: data.messages[0].id };
    } catch (e) {
      return { ok: false, provider: this.name, error: `Network error: ${(e as Error).message}`, retryable: true };
    }
  }
}
