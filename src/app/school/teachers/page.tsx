"use client";

import { useState } from "react";
import { KeyRound, Link2, Pencil, Plus, Users, X } from "lucide-react";
import { Badge, Button, Card, Checkbox, EmptyState, ErrorBanner, Field, Input, LoadingBlock, Modal, PageHeader, Select, StatusBadge, Table, Td, Th } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useApi } from "@/lib/hooks";
import { apiSend } from "@/lib/api";
import { cn, fmtDateTime } from "@/lib/format";
import type { Lookups } from "@/lib/types";

interface TeacherRow {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  employeeId?: string;
  qualification?: string;
  isActive: boolean;
  role: "teacher" | "school_admin";
  lastLoginAt?: string;
  assignments: Array<{ _id: string; className: string; sectionName: string; subjectName: string }>;
}

const emptyTeacher = { name: "", email: "", phone: "", employeeId: "", qualification: "", password: "", role: "teacher" };

export default function TeachersPage() {
  const toast = useToast();
  const list = useApi<TeacherRow[]>("/api/teachers");
  const lookups = useApi<Lookups>("/api/lookups");
  const [create, setCreate] = useState<typeof emptyTeacher | null>(null);
  const [edit, setEdit] = useState<(TeacherRow & { password?: string }) | null>(null);
  const [assign, setAssign] = useState<{ teacher: TeacherRow; classId: string; sectionIds: string[]; subjectIds: string[]; all: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>, ok: string, close: () => void) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      close();
      await list.reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const assignCls = lookups.data?.classes.find((c) => c._id === assign?.classId);

  return (
    <>
      <PageHeader
        title="Teachers"
        description="Teacher accounts and the classes / subjects they can post work for"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreate({ ...emptyTeacher })}>
            Add teacher
          </Button>
        }
      />
      {list.error && <ErrorBanner message={list.error} onRetry={list.reload} />}
      <Card>
        {list.loading && !list.data ? (
          <LoadingBlock />
        ) : !list.data?.length ? (
          <EmptyState icon={<Users className="h-6 w-6" />} title="No teachers yet" description="Add teachers so they can post daily work for their classes." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Teacher</Th>
                <Th>Contact</Th>
                <Th>Assigned to ({lookups.data?.currentYear?.name})</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {list.data.map((t) => (
                <tr key={t._id} className={cn(!t.isActive && "opacity-60")}>
                  <Td>
                    <p className="font-medium text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">
                      {t.employeeId && `${t.employeeId} · `}
                      {t.role === "school_admin" ? "Admin access" : "Teacher"}
                    </p>
                  </Td>
                  <Td>
                    <p className="text-sm">{t.email}</p>
                    <p className="font-mono text-xs text-slate-500">{t.phone}</p>
                  </Td>
                  <Td className="max-w-md">
                    <div className="flex flex-wrap gap-1.5">
                      {t.assignments.length === 0 && <span className="text-xs text-slate-400">Not assigned</span>}
                      {t.assignments.map((a) => (
                        <span key={a._id} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 py-0.5 pl-2 pr-1 text-xs text-slate-700">
                          {a.className} {a.sectionName} · {a.subjectName}
                          <button
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
                            aria-label="Remove assignment"
                            onClick={() => run(() => apiSend(`/api/teacher-assignments/${a._id}`, "DELETE"), "Assignment removed", () => {})}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </Td>
                  <Td>
                    <StatusBadge status={t.isActive ? "active" : "inactive"} />
                    <p className="mt-1 text-xs text-slate-400">Last login: {fmtDateTime(t.lastLoginAt)}</p>
                  </Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="secondary" icon={<Link2 className="h-4 w-4" />} onClick={() => setAssign({ teacher: t, classId: "", sectionIds: [], subjectIds: [], all: false })}>
                        Assign
                      </Button>
                      <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => setEdit({ ...t })} aria-label="Edit" />
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Modal
        open={Boolean(create)}
        onClose={() => setCreate(null)}
        title="Add teacher"
        description="The teacher signs in with this email and password"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreate(null)}>
              Cancel
            </Button>
            <Button
              loading={busy}
              onClick={() =>
                create &&
                run(
                  () => apiSend("/api/teachers", "POST", { ...create, phone: create.phone || undefined, employeeId: create.employeeId || undefined, qualification: create.qualification || undefined }),
                  "Teacher added",
                  () => setCreate(null),
                )
              }
            >
              Add teacher
            </Button>
          </>
        }
      >
        {create && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required>
              <Input value={create.name} onChange={(e) => setCreate({ ...create, name: e.target.value })} />
            </Field>
            <Field label="Employee ID">
              <Input value={create.employeeId} onChange={(e) => setCreate({ ...create, employeeId: e.target.value })} />
            </Field>
            <Field label="Email (login)" required>
              <Input type="email" value={create.email} onChange={(e) => setCreate({ ...create, email: e.target.value })} />
            </Field>
            <Field label="Mobile">
              <Input type="tel" value={create.phone} onChange={(e) => setCreate({ ...create, phone: e.target.value })} />
            </Field>
            <Field label="Qualification">
              <Input value={create.qualification} onChange={(e) => setCreate({ ...create, qualification: e.target.value })} />
            </Field>
            <Field label="Access">
              <Select value={create.role} onChange={(e) => setCreate({ ...create, role: e.target.value })}>
                <option value="teacher">Teacher</option>
                <option value="school_admin">School admin (full access)</option>
              </Select>
            </Field>
            <Field label="Initial password" required hint="At least 8 characters with a letter and a number. Share it with the teacher securely." className="sm:col-span-2">
              <Input type="text" autoComplete="new-password" value={create.password} onChange={(e) => setCreate({ ...create, password: e.target.value })} />
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(edit)}
        onClose={() => setEdit(null)}
        title="Edit teacher"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEdit(null)}>
              Cancel
            </Button>
            <Button
              loading={busy}
              onClick={() =>
                edit &&
                run(
                  () =>
                    apiSend(`/api/teachers/${edit._id}`, "PATCH", {
                      name: edit.name,
                      phone: edit.phone || undefined,
                      employeeId: edit.employeeId,
                      qualification: edit.qualification,
                      isActive: edit.isActive,
                      password: edit.password || undefined,
                    }),
                  "Teacher updated",
                  () => setEdit(null),
                )
              }
            >
              Save
            </Button>
          </>
        }
      >
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </Field>
            <Field label="Employee ID">
              <Input value={edit.employeeId ?? ""} onChange={(e) => setEdit({ ...edit, employeeId: e.target.value })} />
            </Field>
            <Field label="Mobile">
              <Input value={edit.phone ?? ""} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
            </Field>
            <Field label="Qualification">
              <Input value={edit.qualification ?? ""} onChange={(e) => setEdit({ ...edit, qualification: e.target.value })} />
            </Field>
            <Field label="Reset password" hint="Leave blank to keep the current password" className="sm:col-span-2">
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input className="pl-9" autoComplete="new-password" value={edit.password ?? ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
              </div>
            </Field>
            <div className="sm:col-span-2">
              <Checkbox
                label="Account active"
                description="Inactive teachers cannot sign in or post work"
                checked={edit.isActive}
                onChange={(v) => setEdit({ ...edit, isActive: v })}
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(assign)}
        onClose={() => setAssign(null)}
        title={`Assign ${assign?.teacher.name ?? ""}`}
        description="Choose the class, sections and subjects this teacher can post work for"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssign(null)}>
              Cancel
            </Button>
            <Button
              loading={busy}
              disabled={!assign?.classId || !assign.sectionIds.length || (!assign.all && !assign.subjectIds.length)}
              onClick={() =>
                assign &&
                run(
                  () =>
                    apiSend("/api/teacher-assignments", "POST", {
                      teacherId: assign.teacher._id,
                      classId: assign.classId,
                      sectionIds: assign.sectionIds,
                      subjectIds: assign.all ? [] : assign.subjectIds,
                    }),
                  "Assignment saved",
                  () => setAssign(null),
                )
              }
            >
              Save assignment
            </Button>
          </>
        }
      >
        {assign && lookups.data && (
          <div className="space-y-5">
            <Field label="Class">
              <Select value={assign.classId} onChange={(e) => setAssign({ ...assign, classId: e.target.value, sectionIds: [] })}>
                <option value="">Select class</option>
                {lookups.data.classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            {assignCls && (
              <div>
                <p className="mb-2 text-sm font-medium text-slate-700">Sections</p>
                <div className="flex flex-wrap gap-4">
                  {assignCls.sections.map((s) => (
                    <Checkbox
                      key={s._id}
                      label={`Section ${s.name}`}
                      checked={assign.sectionIds.includes(s._id)}
                      onChange={(v) => setAssign({ ...assign, sectionIds: v ? [...assign.sectionIds, s._id] : assign.sectionIds.filter((x) => x !== s._id) })}
                    />
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Subjects</p>
              <Checkbox label="All subjects (class teacher)" checked={assign.all} onChange={(v) => setAssign({ ...assign, all: v })} />
              {!assign.all && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {lookups.data.subjects.map((s) => (
                    <Checkbox
                      key={s._id}
                      label={s.name}
                      checked={assign.subjectIds.includes(s._id)}
                      onChange={(v) => setAssign({ ...assign, subjectIds: v ? [...assign.subjectIds, s._id] : assign.subjectIds.filter((x) => x !== s._id) })}
                    />
                  ))}
                </div>
              )}
            </div>
            {assign.teacher.assignments.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">Current</p>
                <div className="flex flex-wrap gap-1.5">
                  {assign.teacher.assignments.map((a) => (
                    <Badge key={a._id}>
                      {a.className} {a.sectionName} · {a.subjectName}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
