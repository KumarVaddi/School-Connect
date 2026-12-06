"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Rocket, X } from "lucide-react";
import { Card } from "@/components/ui";
import { cn } from "@/lib/format";

export interface SetupStep {
  label: string;
  description: string;
  href: string;
  done: boolean;
}

/** Onboarding progress for a new school; hidden by the caller once complete or dismissed. */
export function SetupChecklist({ steps, onDismiss }: { steps: SetupStep[]; onDismiss: () => void }) {
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / steps.length) * 100);
  const next = steps.find((s) => !s.done);

  return (
    <Card className="mb-6 overflow-hidden">
      <div className="relative flex flex-wrap items-center gap-4 overflow-hidden bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-600 px-5 py-4 text-white">
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-inset ring-white/20">
          <Rocket className="h-5 w-5" />
        </div>
        <div className="min-w-[180px] flex-1">
          <p className="font-semibold">Get your school ready</p>
          <p className="text-sm text-white/80">
            {done} of {steps.length} steps done. {next ? `Next: ${next.label.toLowerCase()}.` : ""}
          </p>
        </div>
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <div className="h-2 flex-1 overflow-hidden sm:w-32 sm:flex-none rounded-full bg-white/20" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
            <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pct}%` }} />
          </div>
          <span className="text-sm font-semibold tabular-nums">{pct}%</span>
          <button onClick={onDismiss} className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Hide setup checklist">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <ol className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.label}>
            <Link href={s.href} className={cn("group flex h-full items-start gap-3 p-4 transition hover:bg-slate-50", s === next && "bg-brand-50/50")}>
              {s.done ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" />}
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm font-medium", s.done ? "text-slate-400 line-through" : "text-slate-800")}>
                  {i + 1}. {s.label}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{s.description}</p>
              </div>
              {!s.done && <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />}
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
