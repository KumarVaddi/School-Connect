import { Types } from "mongoose";

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isObjectId(v: unknown): v is string {
  return typeof v === "string" && Types.ObjectId.isValid(v) && /^[a-f0-9]{24}$/i.test(v);
}

export function oid(v: string | Types.ObjectId): Types.ObjectId {
  return typeof v === "string" ? new Types.ObjectId(v) : v;
}

export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(params: URLSearchParams, maxLimit = 100): Pagination {
  const page = Math.max(1, Number(params.get("page")) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(params.get("limit")) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

export function paged<T>(items: T[], total: number, p: Pagination) {
  return { items, total, page: p.page, limit: p.limit, pages: Math.max(1, Math.ceil(total / p.limit)) };
}

/** Today's date (YYYY-MM-DD) in a given IANA timezone. */
export function todayIn(timezone = "Asia/Kolkata"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
}

/** "2026-12-01" -> "01-12-2026" (the format Indian parents expect). */
export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  return `${d}-${m}-${y}`;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
