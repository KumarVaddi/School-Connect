"use client";

import { useState } from "react";
import { Building2, KeyRound, Mail, MapPin, Phone, Search, ShieldCheck, UserPlus, UserRound } from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState, ErrorBanner, Input, LoadingBlock, Modal, PageHeader, Pagination, StatusBadge, Table, Tabs, Td, Th } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { SchoolActions } from "@/components/platform/SchoolActions";
import { CreateAdminDialog, CredentialsCard, type IssuedCredentials } from "@/components/platform/AdminCredentials";
import { useApi, useDebounced, type Paged } from "@/lib/hooks";
import { apiSend, qs } from "@/lib/api";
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
  contactEmail?: string;
  contactPhone?: string;
}
interface SchoolDetail extends SchoolRow {
  admins: Array<{ _id: string; name: string; email: string; isActive: boolean; lastLoginAt?: string; mustChangePassword?: boolean }>;
  notifications: number;
  approvedAt?: string;
  settings?: { sms?: { enabled?: boolean }; whatsapp?: { enabled?: boolean } };
}
interface Stats {
  schools: number;
  schoolsByStatus: Record<string, number>;
}

type StatusTab = "" | "pending" | "active" | "rejected" | "suspended" | "deactivated";

export default function SchoolsPage() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusTab>("pending");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adminFor, setAdminFor] = useState<SchoolRow | null>(null);
  const [resetCreds, setResetCreds] = useState<IssuedCredentials | null>(null);
  const [resetting, setResetting] = useState<string | null>(null);
  const dq = useDebounced(q);
  const stats = useApi<Stats>("/api/platform/stats");
  const list = useApi<Paged<SchoolRow>>(`/api/platform/schools${qs({ q: dq, status, page, limit: 20 })}`);
  const detail = useApi<SchoolDetail>(openId ? `/api/platform/schools/${openId}` : null);
  const by = stats.data?.schoolsByStatus ?? {};

  const refresh = () => {
    list.reload();
    stats.reload();
    if (openId) detail.reload();
  };

  const resetPassword = async (schoolId: string, admin: { _id: string; name: string; email: string }) => {
    setResetting(admin._id);
    try {
      const res = await apiSend<{ tempPassword: string }>(`/api/platform/schools/${schoolId}/admins/${admin._id}/reset-password`, "POST");
      setResetCreds({ name: admin.name, email: admin.email, tempPassword: res.tempPassword });
      detail.reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setResetting(null);
    }
  };

  const d = detail.data;

  return (
    <>
      <PageHeader title="Schools" description="Review registrations, onboard school admins and manage access" />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs<StatusTab>
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          tabs={[
            { id: "pending", label: "Pending", count: by.pending ?? 0 },
            { id: "active", label: "Active", count: by.active ?? 0 },
            { id: "rejected", label: "Rejected", count: by.rejected ?? 0 },
            { id: "suspended", label: "Suspended", count: by.suspended ?? 0 },
            { id: "deactivated", label: "Deactivated", count: by.deactivated ?? 0 },
            { id: "", label: "All", count: stats.data?.schools },
          ]}
        />
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input className="pl-9" placeholder="Search by name, code, email or city" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
      </div>

      <Card>
        {list.error && <div className="p-4"><ErrorBanner message={list.error} onRetry={list.reload} /></div>}
        {list.loading && !list.data ? (
          <LoadingBlock />
        ) : !list.data?.items.length ? (
          <EmptyState
            icon={status === "pending" ? <ShieldCheck className="h-6 w-6" /> : <Building2 className="h-6 w-6" />}
            title={status === "pending" ? "No registrations waiting" : "No schools found"}
            description={status === "pending" ? "New school sign-ups will appear here for review." : undefined}
          />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>School</Th>
                  <Th>Contact</Th>
                  <Th>Location</Th>
                  <Th className="text-right">Students</Th>
                  <Th>Registered</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {list.data.items.map((s) => (
                  <tr key={s._id} className="transition hover:bg-slate-50/60">
                    <Td>
                      <button className="group flex items-center gap-3 text-left" onClick={() => setOpenId(s._id)}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-violet-50 text-sm font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">
                          {s.name.slice(0, 1)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-slate-900 group-hover:text-brand-600">{s.name}</span>
                          <span className="block truncate text-xs text-slate-500">{s.email}</span>
                        </span>
                      </button>
                    </Td>
                    <Td>
                      <p className="text-slate-800">{s.contactPerson ?? "—"}</p>
                      {s.contactEmail && <p className="text-xs text-slate-500">{s.contactEmail}</p>}
                    </Td>
                    <Td>{[s.address?.city, s.address?.state].filter(Boolean).join(", ")}</Td>
                    <Td className="text-right tabular-nums">{s.students}</Td>
                    <Td className="whitespace-nowrap">{fmtDate(s.createdAt)}</Td>
                    <Td>
                      <StatusBadge status={s.status} />
                    </Td>
                    <Td>
                      <SchoolActions school={s} onChanged={refresh} onApproved={() => setAdminFor(s)} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>

      <Modal open={Boolean(openId)} onClose={() => setOpenId(null)} title={d?.name ?? "School"} description={d ? `Registered ${fmtDate(d.createdAt)} · ${d.code}` : undefined} size="lg">
        {!d ? (
          <LoadingBlock />
        ) : (
          <div className="space-y-6 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge status={d.status} />
              <SchoolActions school={d} onChanged={refresh} onApproved={() => setAdminFor(d)} />
            </div>
            {d.statusReason && (
              <Alert tone={d.status === "active" ? "brand" : "red"} title="Status reason">
                {d.statusReason}
              </Alert>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <Metric label="Students" value={d.students} />
              <Metric label="Teachers" value={d.teachers} />
              <Metric label="Messages sent" value={d.notifications} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Section title="School">
                <Line icon={Mail} value={d.email} />
                <Line icon={Phone} value={d.phone} />
                <Line icon={MapPin} value={[d.address?.line1, d.address?.city, d.address?.state, d.address?.pincode].filter(Boolean).join(", ") || "—"} />
              </Section>
              <Section title="Contact person">
                <Line icon={UserRound} value={d.contactPerson ?? "—"} />
                <Line icon={Mail} value={d.contactEmail ?? "—"} />
                <Line icon={Phone} value={d.contactPhone ?? "—"} />
              </Section>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">School admins</p>
                {d.status === "active" && (
                  <Button size="sm" variant="secondary" icon={<UserPlus className="h-4 w-4" />} onClick={() => setAdminFor(d)}>
                    Add admin
                  </Button>
                )}
              </div>
              {d.admins.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-slate-500">
                  {d.status === "active" ? "No admin yet. Create one so the school can sign in." : "An admin can be created once the school is approved."}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {d.admins.map((a) => (
                    <li key={a._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">
                          {a.name} {a.mustChangePassword && <Badge tone="amber" className="ml-1">Temp password</Badge>}
                          {!a.isActive && <Badge className="ml-1">Disabled</Badge>}
                        </p>
                        <p className="text-xs text-slate-500">
                          {a.email} · Last sign-in {a.lastLoginAt ? fmtDateTime(a.lastLoginAt) : "never"}
                        </p>
                      </div>
                      <Button size="sm" variant="ghost" icon={<KeyRound className="h-4 w-4" />} loading={resetting === a._id} onClick={() => resetPassword(d._id, a)}>
                        Reset password
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <CreateAdminDialog school={adminFor} onClose={() => setAdminFor(null)} onCreated={refresh} />

      <Modal open={Boolean(resetCreds)} onClose={() => setResetCreds(null)} title="New temporary password" description={resetCreds?.name} footer={<Button onClick={() => setResetCreds(null)}>Done</Button>}>
        {resetCreds && <CredentialsCard creds={resetCreds} />}
      </Modal>
    </>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums text-slate-900">{value.toLocaleString("en-IN")}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <p className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Line({ icon: Icon, value }: { icon: React.ComponentType<{ className?: string }>; value: string }) {
  return (
    <p className="flex items-start gap-2 text-slate-700">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <span className="break-words">{value}</span>
    </p>
  );
}
