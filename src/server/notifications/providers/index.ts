import { env } from "../../config/env";
import type { Channel } from "../../models";
import { MockProvider } from "./mock";
import { HttpSmsProvider } from "./smsHttp";
import { WhatsAppCloudProvider } from "./whatsappCloud";
import type { MessageProvider } from "./types";

const live: Record<Channel, MessageProvider> = {
  sms: new HttpSmsProvider(),
  whatsapp: new WhatsAppCloudProvider(),
};
const mock: Record<Channel, MessageProvider> = {
  sms: new MockProvider("sms"),
  whatsapp: new MockProvider("whatsapp"),
};

/**
 * Returns the provider for a channel, or null when the channel cannot send.
 * In "mock" mode (the default) nothing ever leaves the server.
 * In "live" mode a channel only sends if its credentials are configured.
 */
export function getProvider(channel: Channel): MessageProvider | null {
  if (env.notifications.mode !== "live") return mock[channel];
  const p = live[channel];
  return p.isConfigured() ? p : null;
}

export function providerStatus() {
  return {
    mode: env.notifications.mode,
    sms: { configured: env.notifications.mode !== "live" || live.sms.isConfigured(), provider: getProvider("sms")?.name ?? null },
    whatsapp: {
      configured: env.notifications.mode !== "live" || live.whatsapp.isConfigured(),
      provider: getProvider("whatsapp")?.name ?? null,
    },
  };
}

export type { MessageProvider, OutboundMessage, SendResult } from "./types";
