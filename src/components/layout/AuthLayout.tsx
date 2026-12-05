import Link from "next/link";
import { CheckCheck, CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const points = ["Publish homework for every subject in one form", "SMS & WhatsApp to every consenting parent", "Live delivery tracking with automatic retries"];

export function AuthLayout({ title, subtitle, children, wide }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen bg-white">
      <div className="relative hidden w-[44%] overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgb(255_255_255/0.06)_1px,transparent_0)] [background-size:22px_22px]" />
        <Link href="/" className="relative" aria-label="SchoolConnect home">
          <Logo tone="dark" markClassName="rounded-xl shadow-lg shadow-brand-900/50" />
        </Link>

        <div className="relative my-auto max-w-md py-10">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Message parents receive</p>
            <div className="mt-3 rounded-xl rounded-tl-none bg-white p-3.5 text-sm leading-relaxed text-slate-700 shadow-lg">
              <p className="font-semibold text-slate-900">Today&apos;s homework · 1st Class A</p>
              <p className="mt-1 font-indic">Telugu: Write అ to అః, 2 times.</p>
              <p>English: Write A to Z, 2 times.</p>
              <p>Mathematics: Textbook page 25.</p>
              <p className="mt-1 flex items-center justify-end gap-1 text-[11px] text-slate-400">
                Delivered <CheckCheck className="h-3.5 w-3.5 text-sky-500" />
              </p>
            </div>
          </div>
        </div>

        <div className="relative">
          <p className="text-3xl font-semibold leading-tight">Daily homework, delivered to every parent&apos;s phone.</p>
          <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-300" /> {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-16 items-center px-4 sm:px-8 lg:hidden">
          <Link href="/" aria-label="SchoolConnect home">
            <Logo markClassName="h-8 w-8" />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <div className={wide ? "w-full max-w-2xl" : "w-full max-w-sm"}>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
