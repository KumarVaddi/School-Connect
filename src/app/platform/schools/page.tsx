"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Card, EmptyState, ErrorBanner, Input, LoadingBlock, Modal, PageHeader, Pagination, Select, StatusBadge, Table, Td, Th } from "@/components/ui";
import { SchoolActions } from "@/components/platform/SchoolActions";
import { useApi, useDebounced, type Paged } from "@/lib/hooks";
import { qs } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/format";

interface SchoolRow {
  _id: string;
  name: string;
  code: string;
  email: string;
  phone: string;
  status: string;
  statusReason?: string;
  address?: { line1?: string; city?: string; state?: string; pincode?: string };
  createdAt: string;
  students: number;
  teachers: number;
  contactPerson?: string;
}
interface SchoolDetail extends SchoolRow {
  admins: Array<{ _id: string; name: string; email: string; isActive: boolean; lastLoginAt?: string }>;
  notifications: number;
  approvedAt?: string;
  settings?: { sms?: { enabled?: boolean }; whatsapp?: { enabled?: boolean } };
}

export default function SchoolsPage() {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const dq = useDebounced(q);
  const list = useApi<Paged<SchoolRow>>(`/api/platform/schools${qs({ q: dq, status, page, limit: 20 })}`);
  const detail = useApi<SchoolDetail>(openId ? `/api/platform/schools/${openId}` : null);

  return (
    <>
      <PageHeader title="Schools" description="Approve, activate, suspend or deactivate schools" />
      <Card>
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Search by name, code, email or city" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <Select className="w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </Select>
        </div>
        {list.error && <div className="p-4"><ErrorBanner message={list.error} onRetry={list.reload} /></div>}
        {list.loading && !list.data ? (
          <LoadingBlock />
        ) : !list.data?.items.length ? (
          <EmptyState title="No schools found" />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>School</Th>
                  <Th>Location</Th>
                  <Th className="text-right">Students</Th>
                  <Th className="text-right">Teachers</Th>
                  <Th>Registered</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50/60">
                    <Td>
                      <button className="text-left" onClick={() => setOpenId(s._id)}>
                        <p className="font-medium text-slate-900 hover:text-brand-600">{s.name}</p>
                        <p className="text-xs text-slate-500">{s.email}</p>
                      </button>
                    </Td>
                    <Td>{[s.address?.city, s.address?.state].filter(Boolean).join(", ")}</Td>
                    <Td className="text-right tabular-nums">{s.students}</Td>
                    <Td className="text-right tabular-nums">{s.teachers}</Td>
                    <Td>{fmtDate(s.createdAt)}</Td>
                    <Td>
                      <StatusBadge status={s.status} />
                    </Td>
                    <Td>
                      <SchoolActions school={s} onChanged={list.reload} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={Boolean(openId)} onClose={() => setOpenId(null)} title={detail.data?.name ?? "School"} size="lg">
        {!detail.data ? (
          <LoadingBlock />
        ) : (
          <div className="space-y-5 text-sm">
            <div className="grid gap-4 sm:grid-cols-3">
              <Info label="Status" value={<StatusBadge status={detail.data.status} />} />
              <Info label="Students" value={detail.data.students} />
              <Info label="Teachers" value={detail.data.teachers} />
              <Info label="Notifications" value={detail.data.notifications} />
              <Info label="SMS" value={detail.data.settings?.sms?.enabled ? "Enabled" : "Off"} />
              <Info label="WhatsApp" value={detail.data.settings?.whatsapp?.enabled ? "Enabled" : "Off"} />
              <Info label="Phone" value={detail.data.phone} />
              <Info label="Email" value={detail.data.email} />
              <Info label="Approved" value={fmtDate(detail.data.approvedAt)} />
            </div>
            {detail.data.statusReason && <Info label="Status reason" value={detail.data.statusReason} />}
            <Info label="Address" value={[detail.data.address?.line1, detail.data.address?.city, detail.data.address?.state, detail.data.address?.pincode].filter(Boolean).join(", ") || "—"} />
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">School admins</p>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {detail.data.admins.map((a) => (
                  <li key={a._id} className="flex items-center justify-between px-3 py-2">
                    <span>
                      {a.name} <span className="text-slate-500">· {a.email}</span>
                    </span>
                    <span className="text-xs text-slate-500">Last login: {fmtDateTime(a.lastLoginAt)}</span>
                  </li>
                ))}
              </ul>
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
