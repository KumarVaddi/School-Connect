import type { Channel } from "../../models";
import type { MessageProvider, OutboundMessage, SendResult } from "./types";

/**
 * Development provider: never contacts anyone. Simulates outcomes so the UI,
 * retries and resend flows can be tested end to end:
 *  - number ending in 0000 -> permanent failure (invalid number)
 *  - number ending in 9999 -> transient failure every time (exercises retry/backoff)
 *  - anything else         -> delivered
 */
export class MockProvider implements MessageProvider {
  readonly name: string;
  constructor(readonly channel: Channel) {
    this.name = `mock-${channel}`;
  }
  isConfigured() {
    return true;
  }
  async send(msg: OutboundMessage): Promise<SendResult> {
    await new Promise((r) => setTimeout(r, 40));
    if (msg.to.endsWith("0000")) {
      return { ok: false, provider: this.name, error: "Invalid mobile number (simulated)", retryable: false };
    }
    if (msg.to.endsWith("9999")) {
      return { ok: false, provider: this.name, error: "Gateway timeout (simulated)", retryable: true };
    }
    if (process.env.MOCK_LOG_MESSAGES === "true") {
      console.log(`[mock-${this.channel}] -> ${msg.to}\n${msg.body}\n`);
    }
    return { ok: true, provider: this.name, providerMessageId: `mock_${msg.reference}_${msg.attempt}`, simulatedDelivery: true };
  }
}
