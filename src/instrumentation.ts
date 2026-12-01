/**
 * Runs once when the Next.js server starts: connects to MongoDB (starting the
 * in-memory dev database + demo seed if no MONGODB_URI) and starts the
 * background notification worker.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { connectDB } = await import("./server/db/connect");
  const { startNotificationWorker } = await import("./server/notifications/worker");
  try {
    await connectDB();
    startNotificationWorker();
  } catch (e) {
    console.error("[startup] Database connection failed", e);
  }
}
