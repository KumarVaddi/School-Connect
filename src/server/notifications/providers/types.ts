import type { Channel } from "../../models";

export interface OutboundMessage {
  /** E.164 recipient. */
  to: string;
  /** Fully rendered text (used by SMS; kept on record for WhatsApp). */
  body: string;
  /** Ordered template params (SMS DLT variables / WhatsApp body params). */
  params: string[];
  dltTemplateId?: string;
  senderId?: string;
  dltEntityId?: string;
  whatsappTemplateName?: string;
  whatsappLanguage?: string;
  /** Attempt number (1-based); useful for idempotency keys on some gateways. */
  attempt: number;
  /** Our notification id, passed as a client reference where supported. */
  reference: string;
}

export interface SendResult {
  ok: boolean;
  provider: string;
  providerMessageId?: string;
  error?: string;
  /** true => transient failure (timeouts, 429, 5xx): worker will retry with backoff. */
  retryable?: boolean;
  /** Mock only: mark as delivered immediately. */
  simulatedDelivery?: boolean;
}

/**
 * One implementation per vendor. SMS and WhatsApp are fully independent:
 * enabling, configuring or failing one never affects the other.
 */
export interface MessageProvider {
  readonly name: string;
  readonly channel: Channel;
  isConfigured(): boolean;
  send(msg: OutboundMessage): Promise<SendResult>;
}
