import { env } from "../../config/env";
import { toProviderNumber } from "../../utils/phone";
import type { MessageProvider, OutboundMessage, SendResult } from "./types";

/**
 * Generic DLT-compliant SMS gateway adapter (India).
 *
 * TRAI DLT rules: every commercial SMS must carry a registered Principal
 * Entity ID, an approved 6-character Sender ID (header) and the DLT Template ID
 * of a pre-approved template whose fixed text matches exactly; only {#var#}
 * slots may vary. Messages that don't match are blocked by the operator.
 *
 * Indian gateways (MSG91, Gupshup, Kaleyra, Route Mobile, Textlocal...) all
 * accept these fields but name them differently. This adapter posts a neutral
 * JSON payload; to target a specific vendor, copy this file and map the payload
 * and response to that vendor's documented API, then register it in ./index.ts.
 */
export class HttpSmsProvider implements MessageProvider {
  readonly name = "sms-http";
  readonly channel = "sms" as const;

  isConfigured() {
    return Boolean(env.sms.httpUrl && env.sms.apiKey);
  }

  async send(msg: OutboundMessage): Promise<SendResult> {
    const senderId = msg.senderId || env.sms.defaultSenderId;
    const entityId = msg.dltEntityId || env.sms.defaultDltEntityId;
    if (!senderId || !entityId || !msg.dltTemplateId) {
      return { ok: false, provider: this.name, error: "DLT sender ID, entity ID or template ID missing", retryable: false };
    }
    try {
      const res = await fetch(env.sms.httpUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.sms.apiKey}` },
        body: JSON.stringify({
          to: toProviderNumber(msg.to),
          sender: senderId,
          message: msg.body,
          unicode: /[^\x00-\x7F]/.test(msg.body), // Telugu/Hindi need Unicode SMS
          dlt_entity_id: entityId,
          dlt_template_id: msg.dltTemplateId,
          variables: msg.params,
          reference: msg.reference,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        return {
          ok: false,
          provider: this.name,
          error: String(data.message ?? data.error ?? `HTTP ${res.status}`),
          retryable: res.status === 429 || res.status >= 500,
        };
      }
      const id = data.id ?? data.messageId ?? data.message_id ?? data.request_id;
      return { ok: true, provider: this.name, providerMessageId: id ? String(id) : undefined };
    } catch (e) {
      return { ok: false, provider: this.name, error: `Network error: ${(e as Error).message}`, retryable: true };
    }
  }
}
