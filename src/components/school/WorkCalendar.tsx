"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { qs } from "@/lib/api";
import { cn } from "@/lib/format";

/** Month grid of published / draft daily work. Clicking a day filters the list. */
export function WorkCalendar({ today, classId, sectionId, selected, onSelect }: { today: string; classId?: string; sectionId?: string; selected?: string; onSelect: (date: string) => void }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const { data } = useApi<Record<string, { published: number; draft: number }>>(`/api/daily-work/calendar${qs({ month, classId, sectionId })}`);

  const cells = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1));
    const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const lead = (first.getUTCDay() + 6) % 7; // Monday first
    return [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  }, [month]);

  const shift = (n: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + n, 1));
    setMonth(d.toISOString().slice(0, 7));
  };
  const label = new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-semibold text-slate-900">{label}</p>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => shift(-1)} icon={<ChevronLeft className="h-4 w-4" />} aria-label="Previous month" />
          <Button variant="ghost" size="sm" onClick={() => setMonth(today.slice(0, 7))}>
            Today
          </Button>
          <Button variant="ghost" size="sm" onClick={() => shift(1)} icon={<ChevronRight className="h-4 w-4" />} aria-label="Next month" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-400">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((date, i) => {
          if (!date) return <div key={`e${i}`} />;
          const info = data?.[date];
          const isToday = date === today;
          const isSel = date === selected;
          return (
            <button
              key={date}
              onClick={() => onSelect(date)}
              className={cn(
                "flex aspect-square flex-col items-center justify-start rounded-xl border p-1 text-sm transition sm:aspect-auto sm:h-20 sm:items-start sm:p-2",
                isSel ? "border-brand-500 bg-brand-50 ring-2 ring-brand-500/20" : "border-slate-100 bg-white hover:border-slate-300",
              )}
            >
              <span className={cn("tabular-nums", isToday ? "flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-white" : "text-slate-700")}>{Number(date.slice(8))}</span>
              {info && (
                <span className="mt-auto flex flex-wrap gap-1">
                  {info.published > 0 && <span className="rounded bg-emerald-50 px-1 text-[10px] font-medium text-emerald-700 sm:text-[11px]">{info.published} sent</span>}
                  {info.draft > 0 && <span className="hidden rounded bg-slate-100 px-1 text-[11px] text-slate-600 sm:inline">{info.draft} draft</span>}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
