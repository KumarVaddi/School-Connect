"use client";

import { useState } from "react";
import { Building2, CheckCircle2, Clock, GraduationCap, MessageSquareText, Users, XCircle } from "lucide-react";
import { Card, CardHeader, EmptyState, ErrorBanner, LinkButton, LoadingBlock, PageHeader, StatCard, StatusBadge, Table, Td, Th } from "@/components/ui";
import { SchoolActions } from "@/components/platform/SchoolActions";
import { CreateAdminDialog } from "@/components/platform/AdminCredentials";
import { useApi, type Paged } from "@/lib/hooks";
import { fmtDate } from "@/lib/format";

interface Stats {
  schools: number;
  schoolsByStatus: Record<string, number>;
  students: number;
  teachers: number;
  notifications: number;
  notificationsByStatus: Record<string, number>;
  publishedAssignments: number;
}
interface SchoolRow {
  _id: string;
  name: string;
  code: string;
  email: string;
  phone: string;
  status: string;
  address?: { city?: string; state?: string };
  createdAt: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export default function PlatformOverview() {
  const stats = useApi<Stats>("/api/platform/stats");
  const pending = useApi<Paged<SchoolRow>>("/api/platform/schools?status=pending&limit=10");
  const [adminFor, setAdminFor] = useState<SchoolRow | null>(null);
  const reload = () => {
    void stats.reload();
    void pending.reload();
  };
  const s = stats.data;
  const n = s?.notificationsByStatus ?? {};

  return (
    <>
      <PageHeader title="Platform overview" description="All schools registered on SchoolConnect" />
      {stats.error && <ErrorBanner message={stats.error} onRetry={stats.reload} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total schools" value={s?.schools ?? "—"} icon={<Building2 className="h-5 w-5" />} hint={`${s?.schoolsByStatus.active ?? 0} active · ${s?.schoolsByStatus.pending ?? 0} pending`} href="/platform/schools" />
        <StatCard label="Active students" value={s?.students.toLocaleString("en-IN") ?? "—"} icon={<GraduationCap className="h-5 w-5" />} tone="sky" />
        <StatCard label="Teachers" value={s?.teachers ?? "—"} icon={<Users className="h-5 w-5" />} tone="amber" />
        <StatCard label="Notifications" value={s?.notifications.toLocaleString("en-IN") ?? "—"} icon={<MessageSquareText className="h-5 w-5" />} tone="green" hint={`${s?.publishedAssignments ?? 0} assignments published`} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <StatCard label="Delivered / sent" value={((n.delivered ?? 0) + (n.sent ?? 0) + (n.read ?? 0)).toLocaleString("en-IN")} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
        <StatCard label="Failed" value={(n.failed ?? 0).toLocaleString("en-IN")} icon={<XCircle className="h-5 w-5" />} tone="red" />
        <StatCard label="Pending" value={((n.pending ?? 0) + (n.processing ?? 0)).toLocaleString("en-IN")} icon={<Clock className="h-5 w-5" />} tone="amber" />
      </div>

      <Card className="mt-6">
        <CardHeader title="Awaiting approval" description="New schools must be approved before they can sign in" actions={<LinkButton href="/platform/schools" variant="secondary" size="sm">All schools</LinkButton>} />
        {pending.loading && !pending.data ? (
          <LoadingBlock />
        ) : !pending.data?.items.length ? (
          <EmptyState title="No pending registrations" description="New school sign-ups will appear here." icon={<CheckCircle2 className="h-6 w-6" />} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>School</Th>
                <Th>Contact</Th>
                <Th>Location</Th>
                <Th>Registered</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {pending.data.items.map((sc) => (
                <tr key={sc._id}>
                  <Td>
                    <p className="font-medium text-slate-900">{sc.name}</p>
                    <p className="text-xs text-slate-500">{sc.code}</p>
                  </Td>
                  <Td>
                    <p>{sc.contactPerson}</p>
                    <p className="text-xs text-slate-500">
                      {sc.email} · {sc.phone}
                    </p>
                  </Td>
                  <Td>{[sc.address?.city, sc.address?.state].filter(Boolean).join(", ")}</Td>
                  <Td>{fmtDate(sc.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={sc.status} label="Pending approval" />
                  </Td>
                  <Td>
                    <SchoolActions school={sc} onChanged={reload} onApproved={() => setAdminFor(sc)} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      <CreateAdminDialog school={adminFor} onClose={() => setAdminFor(null)} onCreated={reload} />
    </>
  );
}
