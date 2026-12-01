import { cn } from "@/lib/format";

/** Compact delivery indicator: a proportional bar + counts. */
export function DeliverySummary({ s, compact }: { s?: Record<string, number>; compact?: boolean }) {
  const sent = (s?.sent ?? 0) + (s?.delivered ?? 0) + (s?.read ?? 0);
  const failed = s?.failed ?? 0;
  const pending = (s?.pending ?? 0) + (s?.processing ?? 0);
  const skipped = s?.skipped ?? 0;
  const total = sent + failed + pending;
  if (!total && !skipped) return <span className="text-xs text-slate-400">—</span>;
  const pct = (n: number) => `${total ? (n / total) * 100 : 0}%`;
  return (
    <div className={cn("min-w-[140px]", compact && "min-w-[120px]")}>
      <div className="flex h-1.5 gap-[2px] overflow-hidden rounded-full bg-slate-100">
        {sent > 0 && <div style={{ width: pct(sent), background: "#0aac23" }} />}
        {pending > 0 && <div style={{ width: pct(pending), background: "#fbb315" }} />}
        {failed > 0 && <div style={{ width: pct(failed), background: "#dc3c3d" }} />}
      </div>
      <p className="mt-1 text-xs text-slate-500">
        <span className="text-slate-700">{sent}</span> sent
        {failed > 0 && (
          <>
            {" · "}
            <span className="font-medium text-rose-600">{failed} failed</span>
          </>
        )}
        {pending > 0 && <> · {pending} pending</>}
        {!compact && skipped > 0 && <> · {skipped} not sent</>}
      </p>
    </div>
  );
}
