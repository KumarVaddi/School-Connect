"use client";

import { useState } from "react";
import { CalendarRange, Plus, Sparkles, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardHeader, ConfirmDialog, EmptyState, Field, Input, LoadingBlock, Modal, PageHeader, StatusBadge, Table, Tabs, Td, Th, Toggle } from "@/components/ui";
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
  sections: Array<{ _id: string; name: string; studentCount: number }>;
}
interface SubjectRow {
  _id: string;
  name: string;
  code?: string;
  isActive: boolean;
}

type Tab = "years" | "classes" | "subjects";

export default function AcademicsPage() {
  const [tab, setTab] = useState<Tab>("classes");
  return (
    <>
      <PageHeader title="Classes & subjects" description="Academic years, classes, sections and subjects for your school" />
      <div className="mb-6">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "years", label: "Academic years" },
            { id: "classes", label: "Classes & sections" },
            { id: "subjects", label: "Subjects" },
          ]}
        />
      </div>
      {tab === "years" && <Years />}
      {tab === "classes" && <Classes />}
      {tab === "subjects" && <Subjects />}
    </>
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
