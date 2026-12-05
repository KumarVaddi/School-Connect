"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, BookOpenCheck, CheckCircle2, ClipboardList, Clock, FilePen, GraduationCap, Layers, Plus, Send, Users, XCircle } from "lucide-react";
import { Alert, Card, CardHeader, EmptyState, ErrorBanner, Input, LinkButton, LoadingBlock, PageHeader, StatCard } from "@/components/ui";
import { ClassSectionFilters } from "@/components/school/ClassSectionFilters";
import { DeliveryTrend } from "@/components/school/DeliveryTrend";
import { SetupChecklist, type SetupStep } from "@/components/school/SetupChecklist";
import { useSession } from "@/components/layout/Session";
import { useApi, useLocalFlag } from "@/lib/hooks";
import { qs } from "@/lib/api";
import { cn, fmtDate, fmtWeekday } from "@/lib/format";
import type { Lookups } from "@/lib/types";

interface Dashboard {
  date: string;
  totals: { students: number; classes: number; sections: number; teachers: number; classTeachersAssigned: number };
  missingSections: Array<{ sectionId: string; className: string; sectionName: string; classTeacherName: string | null }>;
  today: {
    publishedAssignments: number;
    notificationsSent: number;
    notificationsDelivered: number;
    notificationsFailed: number;
    notificationsPending: number;
    notificationsSkipped: number;
  };
  drafts: number;
  recentWork: Array<{ _id: string; date: string; className: string; sectionNames: string[]; subjects: string[]; createdByName?: string }>;
  trend: Array<{ date: string; sent: number; failed: number; pending: number }>;
}

export default function SchoolDashboard() {
  const { me } = useSession();
  const lookups = useApi<Lookups>("/api/lookups");
  const [f, setF] = useState({ date: "", classId: "", sectionId: "", subjectId: "" });
  const dash = useApi<Dashboard>(`/api/dashboard${qs(f)}`);
  const d = dash.data;
  const isAdmin = me?.role === "school_admin";
  const notifQs = (status: string) => `/school/notifications${qs({ status, from: d?.date, to: d?.date })}`;

  const [checklistHidden, setChecklistHidden] = useLocalFlag("setup-checklist-hidden");
  const l = lookups.data;
  const setupSteps: SetupStep[] =
    l && d
      ? [
          { label: "Set the academic year", description: "Add the current year, e.g. 2026-2027.", href: "/school/academics", done: !!l.currentYear },
          { label: "Add classes & subjects", description: "Use Quick setup for Nursery to 10th.", href: "/school/academics", done: l.classes.length > 0 && l.subjects.length > 0 },
          { label: "Add your teachers", description: "Each teacher gets their own sign-in.", href: "/school/teachers", done: d.totals.teachers > 0 },
          {
            label: "Assign class teachers",
            description: `One per section${d.totals.sections ? ` (${d.totals.classTeachersAssigned}/${d.totals.sections} done)` : ""}.`,
            href: "/school/academics?tab=class-teachers",
            done: d.totals.sections > 0 && d.totals.classTeachersAssigned >= d.totals.sections,
          },
          { label: "Class teachers add students", description: "Or import the whole school from Excel.", href: "/school/students", done: d.totals.students > 0 },
          { label: "Turn on parent messaging", description: "Enable SMS or WhatsApp in Settings.", href: "/school/settings", done: l.channels.sms || l.channels.whatsapp },
          { label: "Publish your first work", description: "Parents get it on their phone instantly.", href: "/school/daily-work/new", done: d.recentWork.length > 0 },
        ]
      : [];
  const showChecklist = isAdmin && !checklistHidden && setupSteps.some((s) => !s.done);
  const attempted = d ? d.today.notificationsSent + d.today.notificationsFailed : 0;
  const deliveryRate = d && attempted ? Math.round((d.today.notificationsSent / attempted) * 100) : null;

  return (
    <>
      <PageHeader
        title={`Hello, ${me?.name?.split(" ")[0] ?? ""}`}
        description={d ? `${fmtWeekday(d.date)}, ${fmtDate(d.date)}` : " "}
        actions={
          <LinkButton href="/school/daily-work/new" icon={<Plus className="h-4 w-4" />}>
            Add today&apos;s work
          </LinkButton>
        }
      />

      {showChecklist && <SetupChecklist steps={setupSteps} onDismiss={() => setChecklistHidden(true)} />}
      {!showChecklist && lookups.data && !lookups.data.currentYear && isAdmin && (
        <div className="mb-6">
          <Alert tone="amber" icon={<AlertTriangle className="h-5 w-5" />} title="Finish setting up your school">
            Add the current academic year, classes and subjects in <Link className="font-medium underline" href="/school/academics">Classes &amp; Subjects</Link>, then add teachers and students.
          </Alert>
        </div>
      )}
      {!showChecklist && lookups.data && !lookups.data.channels.sms && !lookups.data.channels.whatsapp && isAdmin && (
        <div className="mb-6">
          <Alert tone="amber" icon={<AlertTriangle className="h-5 w-5" />} title="Parent messaging is turned off">
            Enable SMS or WhatsApp in <Link className="font-medium underline" href="/school/settings">Settings</Link> so published work reaches parents.
          </Alert>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Input type="date" className="w-44" value={f.date || d?.date || ""} onChange={(e) => setF({ ...f, date: e.target.value })} aria-label="Date" />
        {lookups.data && (
          <ClassSectionFilters
            classes={lookups.data.classes}
            subjects={lookups.data.subjects}
            classId={f.classId}
            sectionId={f.sectionId}
            subjectId={f.subjectId}
            onChange={(v) => setF({ ...f, classId: v.classId, sectionId: v.sectionId, subjectId: v.subjectId ?? "" })}
          />
        )}
        {(f.date || f.classId || f.subjectId) && (
          <button className="text-sm text-brand-600 hover:underline" onClick={() => setF({ date: "", classId: "", sectionId: "", subjectId: "" })}>
            Clear filters
          </button>
        )}
      </div>

      {dash.error && <ErrorBanner message={dash.error} onRetry={dash.reload} />}
      {!d ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Students" value={d.totals.students} icon={<GraduationCap className="h-5 w-5" />} href="/school/students" />
            <StatCard label="Classes" value={d.totals.classes} icon={<ClipboardList className="h-5 w-5" />} tone="sky" href={isAdmin ? "/school/academics" : undefined} />
            <StatCard label="Sections" value={d.totals.sections} icon={<Layers className="h-5 w-5" />} tone="slate" />
            <StatCard label="Teachers" value={d.totals.teachers} icon={<Users className="h-5 w-5" />} tone="amber" href={isAdmin ? "/school/teachers" : undefined} />
          </div>

          <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-slate-500">{f.date ? fmtDate(d.date) : "Today"}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Published work" value={d.today.publishedAssignments} icon={<BookOpenCheck className="h-5 w-5" />} href={`/school/daily-work${qs({ date: d.date })}`} hint={d.drafts ? `${d.drafts} draft(s) waiting` : undefined} />
            <StatCard label="Notifications sent" value={d.today.notificationsSent} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" hint={`${d.today.notificationsDelivered} delivered${deliveryRate !== null ? ` · ${deliveryRate}% success` : ""}`} href={isAdmin ? notifQs("sent_any") : undefined} />
            <StatCard label="Failed" value={d.today.notificationsFailed} icon={<XCircle className="h-5 w-5" />} tone="red" href={isAdmin ? notifQs("failed") : undefined} />
            <StatCard label="Pending" value={d.today.notificationsPending} icon={<Clock className="h-5 w-5" />} tone="amber" hint={d.today.notificationsSkipped ? `${d.today.notificationsSkipped} not sent (no consent etc.)` : undefined} />
          </div>

          {d.totals.sections > 0 && <MissingWork d={d} isAdmin={isAdmin} />}

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader title="Parent notifications" description="Last 7 days, by delivery status" />
              <div className="p-5">
                <DeliveryTrend days={d.trend} />
              </div>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader title="Recently published" actions={<LinkButton href="/school/daily-work" variant="ghost" size="sm">View all</LinkButton>} />
              {d.recentWork.length === 0 ? (
                <EmptyState title="No work published yet" description="Publish today's homework to notify parents." icon={<Send className="h-6 w-6" />} />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {d.recentWork.map((w) => (
                    <li key={w._id}>
                      <Link href={`/school/daily-work/${w._id}`} className="flex items-start gap-3 px-5 py-3 hover:bg-slate-50">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                          <FilePen className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {w.className} · {w.sectionNames.map((s) => `Sec ${s}`).join(", ")}
                          </p>
                          <p className="truncate text-xs text-slate-500">{w.subjects.join(", ")}</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">{fmtDate(w.date)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </>
  );
}

/** Which sections have not received any published work for the selected day. */
function MissingWork({ d, isAdmin }: { d: Dashboard; isAdmin: boolean }) {
  const missing = d.missingSections;
  const total = d.totals.sections;
  const done = Math.max(total - missing.length, 0);
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <Card className="mt-6">
      <CardHeader
        title={missing.length ? "Sections waiting for today's work" : "Every section is covered"}
        description={`${done} of ${total} section${total === 1 ? "" : "s"} have work published for ${fmtDate(d.date)}`}
        actions={
          <div className="flex items-center gap-3">
            <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Sections covered">
              <div className={cn("h-full rounded-full transition-all", pct === 100 ? "bg-emerald-500" : "bg-gradient-to-r from-brand-500 to-violet-500")} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-sm font-semibold tabular-nums text-slate-700">{pct}%</span>
          </div>
        }
      />
      {missing.length === 0 ? (
        <div className="flex items-center gap-3 px-5 py-4 text-sm text-emerald-700">
          <CheckCircle2 className="h-5 w-5" /> All sections have received their daily work.
        </div>
      ) : (
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3">
          {missing.slice(0, 12).map((m) => (
            <li key={m.sectionId} className="flex items-center gap-3 border-b border-slate-100 px-5 py-3 last:border-b-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">{m.sectionName}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-800">
                  {m.className} · Section {m.sectionName}
                </p>
                <p className={cn("truncate text-xs", m.classTeacherName ? "text-slate-500" : "text-rose-600")}>
                  {m.classTeacherName ?? (isAdmin ? "No class teacher assigned" : "No class teacher")}
                </p>
              </div>
              {!isAdmin ? (
                <Link href="/school/daily-work/new" className="text-xs font-medium text-brand-600 hover:underline">
                  Post now
                </Link>
              ) : !m.classTeacherName ? (
                <Link href="/school/academics?tab=class-teachers" className="text-xs font-medium text-brand-600 hover:underline">
                  Assign
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {missing.length > 12 && <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">And {missing.length - 12} more sections.</p>}
    </Card>
  );
}
