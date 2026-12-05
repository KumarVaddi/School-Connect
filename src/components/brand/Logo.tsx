import { cn } from "@/lib/format";

/**
 * SchoolConnect mark: a chat bubble (messages to parents) carrying an open
 * book (daily homework) on the brand gradient. Same artwork as src/app/icon.svg.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-9 w-9 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id="sc-logo-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#sc-logo-bg)" />
      <path d="M22 15h20a8 8 0 0 1 8 8v11a8 8 0 0 1-8 8H30l-8 7v-7a8 8 0 0 1-8-8V23a8 8 0 0 1 8-8Z" fill="#fff" />
      <path d="M31.25 24.2c-2.9-1.9-6.6-2.4-9.75-1.5v11.2c3.15-.9 6.85-.4 9.75 1.5Z" fill="#4f46e5" />
      <path d="M32.75 24.2c2.9-1.9 6.6-2.4 9.75-1.5v11.2c-3.15-.9-6.85-.4-9.75 1.5Z" fill="#7c3aed" />
    </svg>
  );
}

/** Mark + wordmark. `tone="dark"` is for dark backgrounds (sidebar, auth panel). */
export function Logo({ tone = "light", className, markClassName }: { tone?: "light" | "dark"; className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <span className={cn("text-lg font-semibold tracking-tight", tone === "dark" ? "text-white" : "text-slate-900")}>
        School<span className={tone === "dark" ? "text-brand-300" : "text-brand-600"}>Connect</span>
      </span>
    </span>
  );
}
