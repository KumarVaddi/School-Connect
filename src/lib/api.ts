"use client";

export class ApiClientError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
  }
}

async function handle<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined" && !location.pathname.startsWith("/login")) {
      window.location.replace(`/login?next=${encodeURIComponent(location.pathname)}`);
    }
    throw new ApiClientError(body?.error?.message ?? `Request failed (${res.status})`, res.status, body?.error?.details);
  }
  return body?.data as T;
}

export function apiGet<T>(url: string): Promise<T> {
  return fetch(url, { credentials: "same-origin", cache: "no-store" }).then((r) => handle<T>(r));
}

export function apiSend<T>(url: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown): Promise<T> {
  return fetch(url, {
    method,
    credentials: "same-origin",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).then((r) => handle<T>(r));
}

export function apiUpload<T>(url: string, form: FormData): Promise<T> {
  return fetch(url, { method: "POST", credentials: "same-origin", body: form }).then((r) => handle<T>(r));
}

/** Builds a query string, skipping empty values. */
export function qs(params: Record<string, string | number | undefined | null | boolean>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
