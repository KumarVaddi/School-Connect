"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarRange, Layers, Plus, Sparkles, Trash2, UserCheck } from "lucide-react";
import { Badge, Button, Card, CardHeader, ConfirmDialog, EmptyState, Field, Input, LinkButton, LoadingBlock, Modal, PageHeader, Select, Spinner, StatusBadge, Table, Tabs, Td, Th, Toggle } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useApi } from "@/lib/hooks";
import { apiSend } from "@/lib/api";
import { fmtDate } from "@/lib/format";

interface Year {
  _id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}
interface ClassRow {
  _id: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
  studentCount: number;
  sections: Array<{ _id: string; name: string; studentCount: number; classTeacherId?: string | null }>;
}
interface SubjectRow {
  _id: string;
  name: string;
  code?: string;
  isActive: boolean;
}

type Tab = "years" | "classes" | "class-teachers" | "subjects";
const TABS: Tab[] = ["years", "classes", "class-teachers", "subjects"];

export default function AcademicsPage() {
  return (
    <Suspense>
      <Academics />
    </Suspense>
  );
}

function Academics() {
  const sp = useSearchParams();
  const fromUrl = sp.get("tab") as Tab | null;
  const [tab, setTab] = useState<Tab>(fromUrl && TABS.includes(fromUrl) ? fromUrl : "classes");
  return (
    <>
      <PageHeader title="Classes & subjects" description="Academic years, classes, sections, class teachers and subjects for your school" />
      <div className="mb-6">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "years", label: "Academic years" },
            { id: "classes", label: "Classes & sections" },
            { id: "class-teachers", label: "Class teachers" },
            { id: "subjects", label: "Subjects" },
          ]}
        />
      </div>
      {tab === "years" && <Years />}
      {tab === "classes" && <Classes />}
      {tab === "class-teachers" && <ClassTeachers />}
      {tab === "subjects" && <Subjects />}
    </>
  );
}

interface TeacherOption {
  _id: string;
  name: string;
  isActive: boolean;
}

/** One class teacher per section, assigned section by section. */
function ClassTeachers() {
  const classes = useApi<ClassRow[]>("/api/classes");
  const teachers = useApi<TeacherOption[]>("/api/teachers");
  const toast = useToast();
  const [saving, setSaving] = useState<string | null>(null);

  const active = (teachers.data ?? []).filter((t) => t.isActive);
  const name = new Map((teachers.data ?? []).map((t) => [t._id, t.name]));
  const rows = (classes.data ?? []).filter((c) => c.isActive).flatMap((c) => c.sections.map((s) => ({ cls: c, sec: s })));
  const assigned = rows.filter((r) => r.sec.classTeacherId).length;
  const load = new Map<string, number>();
  rows.forEach((r) => r.sec.classTeacherId && load.set(r.sec.classTeacherId, (load.get(r.sec.classTeacherId) ?? 0) + 1));

  const assign = async (sectionId: string, label: string, teacherId: string) => {
    setSaving(sectionId);
    try {
      await apiSend(`/api/sections/${sectionId}`, "PATCH", { classTeacherId: teacherId || null });
      toast.success(teacherId ? `${name.get(teacherId)} is now class teacher of ${label}` : `Class teacher removed from ${label}`);
      await classes.reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(null);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Class teachers"
        description="The class teacher adds students to their section and posts daily work for every subject."
        actions={
          rows.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={assigned} aria-valuemin={0} aria-valuemax={rows.length} aria-label="Sections with a class teacher">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-all" style={{ width: `${(assigned / rows.length) * 100}%` }} />
              </div>
              <span className="text-sm tabular-nums text-slate-600">
                {assigned}/{rows.length} assigned
              </span>
            </div>
          )
        }
      />
      {!classes.data || !teachers.data ? (
        <LoadingBlock />
      ) : !rows.length ? (
        <EmptyState icon={<Layers className="h-6 w-6" />} title="No sections yet" description="Create classes and sections first, then assign a class teacher to each section." />
      ) : !active.length ? (
        <EmptyState icon={<UserCheck className="h-6 w-6" />} title="No teachers yet" description="Add your teachers, then come back to assign them as class teachers." action={<LinkButton href="/school/teachers">Add teachers</LinkButton>} />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Class</Th>
              <Th>Section</Th>
              <Th className="text-right">Students</Th>
              <Th className="w-[320px]">Class teacher</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ cls, sec }, i) => {
              const label = `${cls.name} - ${sec.name}`;
              const firstOfClass = i === 0 || rows[i - 1].cls._id !== cls._id;
              return (
                <tr key={sec._id} className="transition hover:bg-slate-50/60">
                  <Td className={firstOfClass ? "font-medium text-slate-900" : "text-transparent"}>{cls.name}</Td>
                  <Td>
                    <Badge tone="brand">Section {sec.name}</Badge>
                  </Td>
                  <Td className="text-right tabular-nums">{sec.studentCount}</Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <Select
                        aria-label={`Class teacher for ${label}`}
                        value={sec.classTeacherId ?? ""}
                        disabled={saving === sec._id}
                        onChange={(e) => assign(sec._id, label, e.target.value)}
                        className={sec.classTeacherId ? "" : "border-amber-300 bg-amber-50/40 text-slate-500"}
                      >
                        <option value="">Not assigned</option>
                        {active.map((t) => (
                          <option key={t._id} value={t._id}>
                            {t.name}
                            {load.get(t._id) && t._id !== sec.classTeacherId ? ` (${load.get(t._id)} section${load.get(t._id) === 1 ? "" : "s"})` : ""}
                          </option>
                        ))}
                      </Select>
                      {saving === sec._id ? <Spinner className="h-4 w-4" /> : sec.classTeacherId ? <UserCheck className="h-4 w-4 shrink-0 text-emerald-500" /> : <span className="h-4 w-4 shrink-0" />}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </Card>
  );
}

function useRunner(reload: () => Promise<void>) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await reload();
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

function Years() {
  const list = useApi<Year[]>("/api/academic-years");
  const { busy, run } = useRunner(list.reload);
  const y = new Date().getFullYear();
  const [form, setForm] = useState<{ name: string; startDate: string; endDate: string } | null>(null);

  return (
    <Card>
      <CardHeader
        title="Academic years"
        description="Students and daily work belong to the current academic year"
        actions={
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setForm({ name: `${y}-${y + 1}`, startDate: `${y}-06-01`, endDate: `${y + 1}-04-30` })}>
            Add year
          </Button>
        }
      />
      {!list.data ? (
        <LoadingBlock />
      ) : !list.data.length ? (
        <EmptyState icon={<CalendarRange className="h-6 w-6" />} title="No academic year yet" description="Add the current academic year (e.g. 2026-2027) to start." />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Year</Th>
              <Th>Starts</Th>
              <Th>Ends</Th>
              <Th>Status</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {list.data.map((yr) => (
              <tr key={yr._id}>
                <Td className="font-medium text-slate-900">{yr.name}</Td>
                <Td>{fmtDate(yr.startDate)}</Td>
                <Td>{fmtDate(yr.endDate)}</Td>
                <Td>{yr.isCurrent ? <Badge tone="green" dot>Current</Badge> : <span className="text-xs text-slate-400">—</span>}</Td>
                <Td className="text-right">
                  {!yr.isCurrent && (
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="secondary" loading={busy} onClick={() => run(() => apiSend(`/api/academic-years/${yr._id}`, "PATCH", { isCurrent: true }), `${yr.name} is now current`)}>
                        Make current
                      </Button>
                      <Button size="sm" variant="ghost" icon={<Trash2 className="h-4 w-4" />} aria-label="Delete" onClick={() => run(() => apiSend(`/api/academic-years/${yr._id}`, "DELETE"), "Deleted")} />
                    </div>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title="Add academic year"
        size="sm"
        footer={
          <Button
            loading={busy}
            onClick={async () => {
              if (form && (await run(() => apiSend("/api/academic-years", "POST", form), "Academic year added"))) setForm(null);
            }}
          >
            Save
          </Button>
        }
      >
        {form && (
          <div className="space-y-4">
            <Field label="Name" hint="Format: 2026-2027">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Start date">
              <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            </Field>
            <Field label="End date">
              <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            </Field>
          </div>
        )}
      </Modal>
    </Card>
  );
}

function Classes() {
  const list = useApi<ClassRow[]>("/api/classes");
  const { busy, run } = useRunner(list.reload);
  const [newClass, setNewClass] = useState<{ name: string; sections: string } | null>(null);
  const [addSection, setAddSection] = useState<{ classId: string; className: string; name: string } | null>(null);
  const [confirm, setConfirm] = useState<{ kind: "class" | "section"; id: string; label: string } | null>(null);
  const [defaults, setDefaults] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader
        title="Classes & sections"
        actions={
          <>
            <Button size="sm" variant="secondary" icon={<Sparkles className="h-4 w-4" />} onClick={() => setDefaults("A, B")}>
              Quick setup (Nursery – 10th)
            </Button>
            <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setNewClass({ name: "", sections: "A" })}>
              Add class
            </Button>
          </>
        }
      />
      {!list.data ? (
        <LoadingBlock />
      ) : !list.data.length ? (
        <EmptyState title="No classes yet" description="Use Quick setup to create Nursery, LKG, UKG and 1st to 10th Class in one click." />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Class</Th>
              <Th>Sections</Th>
              <Th className="text-right">Students</Th>
              <Th>Active</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {list.data.map((c) => (
              <tr key={c._id}>
                <Td className="font-medium text-slate-900">{c.name}</Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {c.sections.map((s) => (
                      <span key={s._id} className="group inline-flex items-center gap-1 rounded-lg bg-slate-100 py-0.5 pl-2 pr-1 text-xs text-slate-700">
                        {s.name}
                        <span className="text-slate-400">({s.studentCount})</span>
                        <button className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600" aria-label={`Delete section ${s.name}`} onClick={() => setConfirm({ kind: "section", id: s._id, label: `${c.name} - Section ${s.name}` })}>
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <button className="rounded-lg border border-dashed border-slate-300 px-2 py-0.5 text-xs text-slate-500 hover:border-brand-400 hover:text-brand-600" onClick={() => setAddSection({ classId: c._id, className: c.name, name: "" })}>
                      + Section
                    </button>
                  </div>
                </Td>
                <Td className="text-right tabular-nums">{c.studentCount}</Td>
                <Td>
                  <Toggle label="Active" checked={c.isActive} onChange={(v) => run(() => apiSend(`/api/classes/${c._id}`, "PATCH", { isActive: v }), v ? "Class activated" : "Class deactivated")} />
                </Td>
                <Td className="text-right">
                  <Button size="sm" variant="ghost" icon={<Trash2 className="h-4 w-4" />} aria-label="Delete class" onClick={() => setConfirm({ kind: "class", id: c._id, label: c.name })} />
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal
        open={defaults !== null}
        onClose={() => setDefaults(null)}
        title="Quick setup"
        description="Creates Nursery, LKG, UKG and 1st to 10th Class. Existing classes are kept."
        size="sm"
        footer={
          <Button
            loading={busy}
            onClick={async () => {
              const sections = (defaults ?? "").split(",").map((s) => s.trim()).filter(Boolean);
              if (await run(() => apiSend("/api/classes/defaults", "POST", { sections }), "Classes created")) setDefaults(null);
            }}
          >
            Create classes
          </Button>
        }
      >
        <Field label="Sections for each class" hint="Comma separated, e.g. A, B, C">
          <Input value={defaults ?? ""} onChange={(e) => setDefaults(e.target.value)} />
        </Field>
      </Modal>

      <Modal
        open={Boolean(newClass)}
        onClose={() => setNewClass(null)}
        title="Add class"
        size="sm"
        footer={
          <Button
            loading={busy}
            onClick={async () => {
              if (!newClass) return;
              const sections = newClass.sections.split(",").map((s) => s.trim()).filter(Boolean);
              if (await run(() => apiSend("/api/classes", "POST", { name: newClass.name, sections }), "Class added")) setNewClass(null);
            }}
          >
            Save
          </Button>
        }
      >
        {newClass && (
          <div className="space-y-4">
            <Field label="Class name" hint='e.g. "1st Class" or "LKG"'>
              <Input value={newClass.name} onChange={(e) => setNewClass({ ...newClass, name: e.target.value })} />
            </Field>
            <Field label="Sections" hint="Comma separated, e.g. A, B">
              <Input value={newClass.sections} onChange={(e) => setNewClass({ ...newClass, sections: e.target.value })} />
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(addSection)}
        onClose={() => setAddSection(null)}
        title={`Add section to ${addSection?.className ?? ""}`}
        size="sm"
        footer={
          <Button
            loading={busy}
            onClick={async () => {
              if (addSection && (await run(() => apiSend("/api/sections", "POST", { classId: addSection.classId, name: addSection.name }), "Section added"))) setAddSection(null);
            }}
          >
            Save
          </Button>
        }
      >
        {addSection && (
          <Field label="Section name" hint="e.g. C">
            <Input value={addSection.name} onChange={(e) => setAddSection({ ...addSection, name: e.target.value })} />
          </Field>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={`Delete ${confirm?.kind}?`}
        message={`${confirm?.label} will be deleted. This is only possible when it has no students or daily work history.`}
        confirmLabel="Delete"
        danger
        loading={busy}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          if (confirm && (await run(() => apiSend(`/api/${confirm.kind === "class" ? "classes" : "sections"}/${confirm.id}`, "DELETE"), "Deleted"))) setConfirm(null);
        }}
      />
    </Card>
  );
}

function Subjects() {
  const list = useApi<SubjectRow[]>("/api/subjects");
  const { busy, run } = useRunner(list.reload);
  const [name, setName] = useState("");

  return (
    <Card>
      <CardHeader
        title="Subjects"
        actions={
          <Button size="sm" variant="secondary" icon={<Sparkles className="h-4 w-4" />} loading={busy} onClick={() => run(() => apiSend("/api/subjects/defaults", "POST"), "Common subjects added")}>
            Add common subjects
          </Button>
        }
      />
      <form
        className="flex gap-2 border-b border-slate-100 p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (name.trim() && (await run(() => apiSend("/api/subjects", "POST", { name }), "Subject added"))) setName("");
        }}
      >
        <Input placeholder="New subject, e.g. Telugu" value={name} onChange={(e) => setName(e.target.value)} className="max-w-sm" />
        <Button type="submit" loading={busy} icon={<Plus className="h-4 w-4" />}>
          Add
        </Button>
      </form>
      {!list.data ? (
        <LoadingBlock />
      ) : !list.data.length ? (
        <EmptyState title="No subjects yet" description="Add Telugu, English, Mathematics and others." />
      ) : (
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.data.map((s) => (
            <div key={s._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
              <div>
                <p className="font-medium text-slate-800">{s.name}</p>
                {!s.isActive && <StatusBadge status="inactive" />}
              </div>
              <div className="flex items-center gap-2">
                <Toggle label={`${s.name} active`} checked={s.isActive} onChange={(v) => run(() => apiSend(`/api/subjects/${s._id}`, "PATCH", { isActive: v }), "Saved")} />
                <Button size="sm" variant="ghost" icon={<Trash2 className="h-4 w-4" />} aria-label={`Delete ${s.name}`} onClick={() => run(() => apiSend(`/api/subjects/${s._id}`, "DELETE"), "Subject deleted")} />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
