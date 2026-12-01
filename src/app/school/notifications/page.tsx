"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, MessageSquareText, RefreshCw, Search } from "lucide-react";
import { Button, Card, EmptyState, ErrorBanner, Input, LoadingBlock, Modal, PageHeader, Pagination, Select, StatusBadge, Table, Td, Th } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { ClassSectionFilters } from "@/components/school/ClassSectionFilters";
import { useApi, useDebounced, type Paged } from "@/lib/hooks";
import { apiSend, qs } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { Lookups, NotificationRow } from "@/lib/types";

function History() {
  const sp = useSearchParams();
  const toast = useToast();
  const lookups = useApi<Lookups>("/api/lookups");
  const [q, setQ] = useState("");
  const [f, setF] = useState({
    from: sp.get("from") ?? "",
    to: sp.get("to") ?? "",
    classId: "",
    sectionId: "",
    channel: "",
    status: sp.get("status") ?? "",
  });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<NotificationRow | null>(null);
  const [resending, setResending] = useState(false);
  const dq = useDebounced(q);
  const query = { q: dq, ...f };
  const list = useApi<Paged<NotificationRow>>(`/api/notifications${qs({ ...query, page, limit: 25 })}`);
  const upd = (p: Partial<typeof f>) => {
    setF({ ...f, ...p });
    setPage(1);
  };

  const resend = async (ids: string[]) => {
    setResending(true);
    try {
      const r = await apiSend<{ requeued: number }>("/api/notifications/resend", "POST", { notificationIds: ids });
      toast.success(`${r.requeued} message(s) queued again`);
      setSelected(null);
      await list.reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setResending(false);
    }
  };

  const failedOnPage = list.data?.items.filter((n) => n.status === "failed") ?? [];

  return (
    <>
      <PageHeader
        title="Parent messages"
        description="Every SMS and WhatsApp message sent to parents, with delivery status"
        actions={
          <>
            {failedOnPage.length > 0 && (
              <Button variant="secondary" icon={<RefreshCw className="h-4 w-4" />} loading={resending} onClick={() => resend(failedOnPage.map((n) => n._id))}>
                Resend {failedOnPage.length} failed
              </Button>
            )}
            <a href={`/api/notifications/export${qs(query)}`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Download className="h-4 w-4" /> Export CSV
            </a>
          </>
        }
      />
      <Card>
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Student, parent or mobile"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Input type="date" className="w-40" value={f.from} onChange={(e) => upd({ from: e.target.value })} aria-label="From date" title="From" />
          <Input type="date" className="w-40" value={f.to} onChange={(e) => upd({ to: e.target.value })} aria-label="To date" title="To" />
          {lookups.data && <ClassSectionFilters className="w-36" classes={lookups.data.classes} classId={f.classId} sectionId={f.sectionId} onChange={(v) => upd({ classId: v.classId, sectionId: v.sectionId })} />}
          <Select className="w-32" value={f.channel} onChange={(e) => upd({ channel: e.target.value })} aria-label="Channel">
            <option value="">All channels</option>
            <option value="sms">SMS</option>
            <option value="whatsapp">WhatsApp</option>
          </Select>
          <Select className="w-36" value={f.status} onChange={(e) => upd({ status: e.target.value })} aria-label="Status">
            <option value="">All statuses</option>
            <option value="sent_any">Sent / delivered</option>
            <option value="delivered">Delivered</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
            <option value="skipped">Not sent</option>
          </Select>
        </div>
        {list.error && (
          <div className="p-4">
            <ErrorBanner message={list.error} onRetry={list.reload} />
          </div>
        )}
        {list.loading && !list.data ? (
          <LoadingBlock />
        ) : !list.data?.items.length ? (
          <EmptyState icon={<MessageSquareText className="h-6 w-6" />} title="No messages found" description="Messages appear here after daily work is published." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Date & time</Th>
                  <Th>Student</Th>
                  <Th>Parent mobile</Th>
                  <Th>Class</Th>
                  <Th>Work</Th>
                  <Th>Channel</Th>
                  <Th>Status</Th>
                  <Th>Reason</Th>
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((n) => (
                  <tr key={n._id} className="cursor-pointer hover:bg-slate-50/70" onClick={() => setSelected(n)}>
                    <Td className="whitespace-nowrap text-xs">{fmtDateTime(n.createdAt)}</Td>
                    <Td>
                      <p className="font-medium text-slate-900">{n.studentName}</p>
                      <p className="text-xs text-slate-500">{n.guardianName}</p>
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-xs">{n.recipient || "—"}</Td>
                    <Td className="whitespace-nowrap">
                      {n.className} - {n.sectionName}
                    </Td>
                    <Td className="whitespace-nowrap">
                      <Link href={`/school/daily-work/${n.dailyAssignmentId}`} onClick={(e) => e.stopPropagation()} className="text-brand-600 hover:underline">
                        {fmtDate(n.workDate)}
                      </Link>
                    </Td>
                    <Td>{n.channel === "sms" ? "SMS" : "WhatsApp"}</Td>
                    <Td>
                      <StatusBadge status={n.status} />
                    </Td>
                    <Td className="max-w-[220px] truncate text-xs text-slate-500" title={n.failureReason || n.skipReason}>
                      {n.failureReason || n.skipReason}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Message details"
        description={selected ? `${selected.studentName} · ${selected.channel === "sms" ? "SMS" : "WhatsApp"}` : undefined}
        footer={
          selected?.status === "failed" ? (
            <Button icon={<RefreshCw className="h-4 w-4" />} loading={resending} onClick={() => resend([selected._id])}>
              Resend
            </Button>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <Info label="Status" value={<StatusBadge status={selected.status} />} />
              <Info label="Attempts" value={selected.attempts} />
              <Info label="Parent" value={selected.guardianName ?? "—"} />
              <Info label="Mobile" value={<span className="font-mono text-xs">{selected.recipient || "—"}</span>} />
              <Info label="Sent" value={fmtDateTime(selected.sentAt)} />
              <Info label="Delivered" value={fmtDateTime(selected.deliveredAt)} />
            </div>
            {(selected.failureReason || selected.skipReason) && <Info label="Reason" value={selected.failureReason || selected.skipReason} />}
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">Message</p>
              <div className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 leading-relaxed text-slate-700">{selected.body}</div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-0.5 text-slate-800">{value}</div>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <History />
    </Suspense>
  );
}
