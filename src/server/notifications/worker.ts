import { Types } from "mongoose";
import { env } from "../config/env";
import { connectDB } from "../db/connect";
import { Notification, NotificationTemplate, School, type Channel } from "../models";
import { getProvider } from "./providers";

/**
 * Background notification worker.
 *
 * Notifications are a durable queue in MongoDB (status = pending). Each tick the
 * worker atomically claims rows with findOneAndUpdate (pending -> processing),
 * so several app instances can run workers concurrently without double-sending.
 * Transient failures are retried with exponential backoff; rows stuck in
 * "processing" (crashed worker) are released after a timeout.
 *
 * For very high volume this can be swapped for a dedicated queue (Azure Service
 * Bus, BullMQ) without touching the publish flow.
 */
const BACKOFF_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];
const STALE_LOCK_MS = 5 * 60_000;
const CONCURRENCY = 5;

const g = globalThis as unknown as { __notifWorker?: { timer?: NodeJS.Timeout; running: boolean; kicked: boolean } };
const state = (g.__notifWorker ??= { running: false, kicked: false });

type ClaimedNotification = NonNullable<Awaited<ReturnType<typeof claimNext>>>;

async function claimNext() {
  const now = new Date();
  return Notification.findOneAndUpdate(
    { status: "pending", nextAttemptAt: { $lte: now } },
    { $set: { status: "processing", lockedAt: now }, $inc: { attempts: 1 } },
    { sort: { nextAttemptAt: 1 }, returnDocument: "after" },
  )
    .setOptions({ crossTenant: true })
    .lean();
}

async function processOne(n: ClaimedNotification, schoolCache: Map<string, Awaited<ReturnType<typeof loadSchool>>>) {
  const sid = String(n.schoolId);
  if (!schoolCache.has(sid)) schoolCache.set(sid, await loadSchool(n.schoolId));
  const school = schoolCache.get(sid);
  const channel = n.channel as Channel;
  const fail = (reason: string) =>
    Notification.updateOne(
      { _id: n._id, schoolId: n.schoolId },
      { $set: { status: "failed", failureReason: reason, lockedAt: null } },
    );

  if (!school || school.status !== "active") return fail("School account is not active");
  if (!school.settings?.[channel]?.enabled) return fail(`${channel.toUpperCase()} disabled for school`);
  const provider = getProvider(channel);
  if (!provider) return fail(`${channel.toUpperCase()} provider not configured`);

  const tpl = n.templateId
    ? await NotificationTemplate.findOne({ _id: n.templateId, schoolId: { $in: [n.schoolId, null] } }).lean()
    : null;

  const res = await provider.send({
    to: n.recipient!,
    body: n.body,
    params: n.params ?? [],
    dltTemplateId: tpl?.dltTemplateId ?? undefined,
    whatsappTemplateName: tpl?.whatsappTemplateName ?? (channel === "whatsapp" ? "daily_work_update" : undefined),
    whatsappLanguage: tpl?.whatsappLanguage ?? "en",
    senderId: school.settings?.sms?.senderId ?? undefined,
    dltEntityId: school.settings?.sms?.dltEntityId ?? undefined,
    attempt: n.attempts,
    reference: String(n._id),
  });

  const now = new Date();
  if (res.ok) {
    await Notification.updateOne(
      { _id: n._id, schoolId: n.schoolId },
      {
        $set: {
          status: res.simulatedDelivery ? "delivered" : "sent",
          provider: res.provider,
          providerMessageId: res.providerMessageId,
          sentAt: now,
          ...(res.simulatedDelivery ? { deliveredAt: now } : {}),
          failureReason: null,
          lockedAt: null,
        },
      },
    );
  } else if (res.retryable && n.attempts < n.maxAttempts) {
    const delay = BACKOFF_MS[Math.min(n.attempts - 1, BACKOFF_MS.length - 1)];
    await Notification.updateOne(
      { _id: n._id, schoolId: n.schoolId },
      {
        $set: {
          status: "pending",
          provider: res.provider,
          failureReason: `Attempt ${n.attempts}: ${res.error}`,
          nextAttemptAt: new Date(now.getTime() + delay),
          lockedAt: null,
        },
      },
    );
  } else {
    await Notification.updateOne(
      { _id: n._id, schoolId: n.schoolId },
      { $set: { status: "failed", provider: res.provider, failureReason: res.error, lockedAt: null } },
    );
  }
}

async function loadSchool(id: Types.ObjectId) {
  return School.findById(id).select("status settings").lean();
}

export async function runWorkerTick(): Promise<number> {
  if (state.running) {
    state.kicked = true;
    return 0;
  }
  state.running = true;
  let processed = 0;
  try {
    await connectDB();
    // Release rows abandoned by a crashed worker.
    await Notification.updateMany(
      { status: "processing", lockedAt: { $lt: new Date(Date.now() - STALE_LOCK_MS) } },
      { $set: { status: "pending", lockedAt: null } },
    ).setOptions({ crossTenant: true });

    const schoolCache = new Map<string, Awaited<ReturnType<typeof loadSchool>>>();
    do {
      state.kicked = false;
      let exhausted = false;
      while (!exhausted && processed < env.notifications.batchSize * 20) {
        const batch: ClaimedNotification[] = [];
        for (let i = 0; i < CONCURRENCY; i++) {
          const n = await claimNext();
          if (!n) {
            exhausted = true;
            break;
          }
          batch.push(n);
        }
        await Promise.all(
          batch.map((n) =>
            processOne(n, schoolCache).catch(async (e) => {
              console.error("[worker] notification failed unexpectedly", e);
              await Notification.updateOne(
                { _id: n._id, schoolId: n.schoolId },
                { $set: { status: "pending", nextAttemptAt: new Date(Date.now() + 60_000), lockedAt: null } },
              );
            }),
          ),
        );
        processed += batch.length;
      }
    } while (state.kicked);
  } catch (e) {
    console.error("[worker] tick failed", e);
  } finally {
    state.running = false;
  }
  return processed;
}

/** Process the queue now (called right after publish / resend). */
export function kickWorker() {
  if (!env.notifications.workerEnabled) return;
  setImmediate(() => void runWorkerTick());
}

export function startNotificationWorker() {
  if (!env.notifications.workerEnabled || state.timer) return;
  state.timer = setInterval(() => void runWorkerTick(), env.notifications.workerIntervalMs);
  state.timer.unref?.();
  console.log(`[worker] Notification worker started (mode=${env.notifications.mode})`);
}
