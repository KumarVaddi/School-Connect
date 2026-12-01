import { NextResponse } from "next/server";
import { parseQuery, schoolApi } from "@/server/http/handler";
import { exportHistoryCsv, historyQuery } from "@/server/services/notification.service";

export const GET = schoolApi(
  ["school_admin"],
  async ({ req, auth }) => {
    const csv = await exportHistoryCsv(auth, parseQuery(req, historyQuery));
    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="notification-history-${stamp}.csv"`,
      },
    });
  },
  { perMinute: 10 },
);
