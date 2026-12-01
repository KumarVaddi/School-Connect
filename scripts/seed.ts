/**
 * Seeds a real MongoDB (MONGODB_URI) with the demo dataset, or creates only
 * the platform super admin when PLATFORM_ADMIN_EMAIL/PASSWORD are set.
 *
 *   npm run seed                                   # demo data (reads .env.local)
 *   PLATFORM_ADMIN_EMAIL=you@x.com PLATFORM_ADMIN_PASSWORD=... npm run seed
 *
 * Queued demo notifications are left "pending" for the app's worker to send.
 */
process.env.NOTIFICATION_WORKER = "false";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Set MONGODB_URI (e.g. in .env.local)");
  const mongoose = (await import("mongoose")).default;
  await import("../src/server/models");
  const { PlatformAdmin } = await import("../src/server/models");
  const { hashPassword } = await import("../src/server/auth/password");
  const { seedDemoData } = await import("../src/server/db/seed");

  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));

  const email = process.env.PLATFORM_ADMIN_EMAIL;
  const password = process.env.PLATFORM_ADMIN_PASSWORD;
  if (email && password) {
    if (await PlatformAdmin.exists({ email: email.toLowerCase() })) {
      console.log("Platform admin already exists");
    } else {
      await PlatformAdmin.create({ name: "Platform Admin", email, passwordHash: await hashPassword(password) });
      console.log(`Created platform admin ${email}`);
    }
  } else if (await PlatformAdmin.exists({})) {
    console.log("Database already has data; demo seed skipped.");
  } else {
    await seedDemoData();
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
