import { Notification } from "../models";

type ReceiptStatus = "sent" | "delivered" | "read" | "failed";

/** Which current statuses each receipt may overwrite (receipts can arrive out of order). */
const ALLOWED_FROM: Record<ReceiptStatus, string[]> = {
  sent: ["processing", "pending"],
  delivered: ["processing", "pending", "sent"],
  read: ["processing", "pending", "sent", "delivered"],
  failed: ["processing", "pending", "sent"],
};

/** Applies a provider delivery receipt, matched by providerMessageId (cross-tenant lookup by unique id). */
export async function applyReceipt(providerMessageId: string, status: ReceiptStatus, at: Date, reason?: string) {
  const set: Record<string, unknown> = { status };
  if (status === "delivered") set.deliveredAt = at;
  if (status === "read") {
    set.readAt = at;
    set.deliveredAt = at;
  }
  if (status === "failed") set.failureReason = reason ?? "Delivery failed";
  const res = await Notification.updateOne(
    { providerMessageId, status: { $in: ALLOWED_FROM[status] } } as Record<string, unknown>,
    { $set: set },
  ).setOptions({ crossTenant: true });
  return res.modifiedCount;
}
