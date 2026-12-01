"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpenCheck, Plus } from "lucide-react";
import { Card, EmptyState, ErrorBanner, Input, LinkButton, LoadingBlock, PageHeader, Pagination, Select, StatusBadge, Table, Tabs, Td, Th } from "@/components/ui";
import { ClassSectionFilters } from "@/components/school/ClassSectionFilters";
import { DeliverySummary } from "@/components/school/DeliverySummary";
import { WorkCalendar } from "@/components/school/WorkCalendar";
import { useSession } from "@/components/layout/Session";
import { useApi, type Paged } from "@/lib/hooks";
import { qs } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import type { DailyWork, Lookups } from "@/lib/types";

function DailyWorkList() {
  const sp = useSearchParams();
  const { me } = useSession();
  const lookups = useApi<Lookups>("/api/lookups");
  const [view, setView] = useState<"list" | "calendar">("list");
  const [f, setF] = useState({ date: sp.get("date") ?? "", classId: "", sectionId: "", subjectId: "", status: "", mine: "" });
  const [page, setPage] = useState(1);
  const list = useApi<Paged<DailyWork>>(`/api/daily-work${qs({ ...f, page, limit: 20 })}`);
  const upd = (p: Partial<typeof f>) => {
    setF({ ...f, ...p });
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Daily work"
        description="Homework and classwork history for all classes"
        actions={
          <LinkButton href="/school/daily-work/new" icon={<Plus className="h-4 w-4" />}>
            Add daily work
          </LinkButton>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs
          value={view}
          onChange={setView}
          tabs={[
            { id: "list", label: "List" },
            { id: "calendar", label: "Calendar" },
          ]}
        />
        <div className="hidden h-6 w-px bg-slate-200 sm:block" />
        <Input type="date" className="w-44" value={f.date} onChange={(e) => upd({ date: e.target.value })} aria-label="Date" />
        {lookups.data && (
          <ClassSectionFilters
            classes={lookups.data.classes}
            subjects={lookups.data.subjects}
            classId={f.classId}
            sectionId={f.sectionId}
            subjectId={f.subjectId}
            onChange={(v) => upd({ classId: v.classId, sectionId: v.sectionId, subjectId: v.subjectId ?? "" })}
          />
        )}
        <Select className="w-36" value={f.status} onChange={(e) => upd({ status: e.target.value })} aria-label="Status">
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </Select>
        {me?.role === "teacher" && (
          <Select className="w-36" value={f.mine} onChange={(e) => upd({ mine: e.target.value })} aria-label="Created by">
            <option value="">Everyone</option>
            <option value="true">Created by me</option>
          </Select>
        )}
        {(f.date || f.classId || f.status || f.subjectId || f.mine) && (
          <button className="text-sm text-brand-600 hover:underline" onClick={() => upd({ date: "", classId: "", sectionId: "", subjectId: "", status: "", mine: "" })}>
            Clear
          </button>
        )}
      </div>

      <div className={view === "calendar" ? "grid gap-6 xl:grid-cols-[1.1fr_1fr]" : ""}>
        {view === "calendar" && lookups.data && (
          <Card className="p-5">
            <WorkCalendar today={lookups.data.today} classId={f.classId} sectionId={f.sectionId} selected={f.date} onSelect={(d) => upd({ date: d === f.date ? "" : d })} />
          </Card>
        )}
        <Card>
          {list.error && (
            <div className="p-4">
              <ErrorBanner message={list.error} onRetry={list.reload} />
            </div>
          )}
          {list.loading && !list.data ? (
            <LoadingBlock />
          ) : !list.data?.items.length ? (
            <EmptyState
              icon={<BookOpenCheck className="h-6 w-6" />}
              title="No daily work found"
              description={f.date ? `Nothing for ${fmtDate(f.date)} with these filters.` : "Publish homework to notify parents."}
              action={<LinkButton href="/school/daily-work/new">Add daily work</LinkButton>}
            />
          ) : view === "list" ? (
            <>
              <Table>
                <thead>
                  <tr>
                    <Th>Date</Th>
                    <Th>Class</Th>
                    <Th>Subjects</Th>
                    <Th>Status</Th>
                    <Th>Parents notified</Th>
                    <Th>By</Th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.items.map((w) => (
                    <tr key={w._id} className="cursor-pointer hover:bg-slate-50/70">
                      <Td className="whitespace-nowrap">
                        <Link href={`/school/daily-work/${w._id}`} className="font-medium text-slate-900 hover:text-brand-600">
                          {fmtDate(w.date)}
                        </Link>
                      </Td>
                      <Td>
                        <Link href={`/school/daily-work/${w._id}`} className="block">
                          {w.className}
                          <span className="block text-xs text-slate-500">Section {w.sectionNames?.join(", ")}</span>
                        </Link>
                      </Td>
                      <Td className="max-w-xs">
                        <p className="truncate">{w.subjects.map((s) => s.subjectName).join(", ")}</p>
                      </Td>
                      <Td>
                        <StatusBadge status={w.status} />
                      </Td>
                      <Td>{w.status === "published" ? <DeliverySummary s={w.notificationSummary} compact /> : <span className="text-xs text-slate-400">Not sent yet</span>}</Td>
                      <Td className="text-xs text-slate-500">{w.createdByName}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />
            </>
          ) : (
            <ul className="divide-y divide-slate-100">
              {list.data.items.map((w) => (
                <li key={w._id}>
                  <Link href={`/school/daily-work/${w._id}`} className="block px-5 py-3 hover:bg-slate-50">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-800">
                        {w.className} · Sec {w.sectionNames?.join(", ")}
                      </p>
                      <StatusBadge status={w.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {fmtDate(w.date)} · {w.subjects.map((s) => s.subjectName).join(", ")}
                    </p>
                  </Link>
                </li>
              ))}
              <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function DailyWorkPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <DailyWorkList />
    </Suspense>
  );
}
