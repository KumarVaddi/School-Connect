"use client";

import { useRef, useState } from "react";
import { CheckCircle2, ImageUp, MessageCircle, MessageSquareText, Plus, Trash2 } from "lucide-react";
import { Alert, Badge, Button, Card, CardHeader, Checkbox, Field, Input, LoadingBlock, Modal, PageHeader, Tabs, Textarea, Toggle } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useSession } from "@/components/layout/Session";
import { useApi } from "@/lib/hooks";
import { apiSend, apiUpload } from "@/lib/api";

interface SchoolProfile {
  _id: string;
  name: string;
  code: string;
  email: string;
  phone: string;
  contactPerson?: string;
  logoKey?: string;
  address?: { line1?: string; city?: string; state?: string; pincode?: string };
  settings: {
    messageSignature?: string;
    sms: { enabled: boolean; senderId?: string; dltEntityId?: string };
    whatsapp: { enabled: boolean };
  };
  providers: { mode: "mock" | "live"; sms: { configured: boolean; provider: string | null }; whatsapp: { configured: boolean; provider: string | null } };
}
interface Template {
  _id: string;
  name: string;
  channel: "sms" | "whatsapp";
  body: string;
  dltTemplateId?: string;
  whatsappTemplateName?: string;
  whatsappLanguage?: string;
  paramOrder: string[];
  isDefault: boolean;
  isActive: boolean;
}

type Tab = "profile" | "messaging" | "templates" | "account";

export default function SettingsPage() {
  const { me } = useSession();
  const isAdmin = me?.role === "school_admin";
  const [picked, setTab] = useState<Tab | null>(null);
  const tab: Tab = picked ?? (isAdmin ? "profile" : "account");

  const tabs: Array<{ id: Tab; label: string }> = isAdmin
    ? [
        { id: "profile", label: "School profile" },
        { id: "messaging", label: "SMS & WhatsApp" },
        { id: "templates", label: "Message templates" },
        { id: "account", label: "My account" },
      ]
    : [{ id: "account", label: "My account" }];

  return (
    <>
      <PageHeader title="Settings" />
      <div className="mb-6">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
      </div>
      {tab === "profile" && isAdmin && <Profile />}
      {tab === "messaging" && isAdmin && <Messaging />}
      {tab === "templates" && isAdmin && <Templates />}
      {tab === "account" && <Account />}
    </>
  );
}

function useProfile() {
  return useApi<SchoolProfile>("/api/school");
}

function Profile() {
  const school = useProfile();
  if (!school.data) return <LoadingBlock />;
  return <ProfileForm initial={school.data} reload={school.reload} />;
}

function ProfileForm({ initial, reload }: { initial: SchoolProfile; reload: () => Promise<void> }) {
  const toast = useToast();
  const [f, setF] = useState<SchoolProfile>(initial);
  const [busy, setBusy] = useState(false);
  const [logoVer, setLogoVer] = useState(0);
  const [hasLogo, setHasLogo] = useState(Boolean(initial.logoKey));
  const input = useRef<HTMLInputElement>(null);

  const save = async () => {
    setBusy(true);
    try {
      await apiSend("/api/school", "PATCH", {
        name: f.name,
        email: f.email,
        phone: f.phone,
        contactPerson: f.contactPerson,
        address: f.address,
        settings: { messageSignature: f.settings.messageSignature },
      });
      toast.success("School profile saved");
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const uploadLogo = async (file?: File) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      await apiUpload("/api/school/logo", fd);
      toast.success("Logo updated");
      setLogoVer((v) => v + 1);
      setHasLogo(true);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader title="School profile" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="School name" className="sm:col-span-2">
            <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </Field>
          <Field label="Contact person">
            <Input value={f.contactPerson ?? ""} onChange={(e) => setF({ ...f, contactPerson: e.target.value })} />
          </Field>
          <Field label="Message signature" hint='Shown at the end of parent messages, e.g. "ABC School"'>
            <Input maxLength={60} value={f.settings.messageSignature ?? ""} onChange={(e) => setF({ ...f, settings: { ...f.settings, messageSignature: e.target.value } })} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input value={f.address?.line1 ?? ""} onChange={(e) => setF({ ...f, address: { ...f.address, line1: e.target.value } })} />
          </Field>
          <Field label="City">
            <Input value={f.address?.city ?? ""} onChange={(e) => setF({ ...f, address: { ...f.address, city: e.target.value } })} />
          </Field>
          <Field label="State">
            <Input value={f.address?.state ?? ""} onChange={(e) => setF({ ...f, address: { ...f.address, state: e.target.value } })} />
          </Field>
          <Field label="Pincode">
            <Input maxLength={6} value={f.address?.pincode ?? ""} onChange={(e) => setF({ ...f, address: { ...f.address, pincode: e.target.value } })} />
          </Field>
        </div>
        <div className="flex justify-end border-t border-slate-100 px-5 py-3">
          <Button loading={busy} onClick={save}>
            Save changes
          </Button>
        </div>
      </Card>
      <Card>
        <CardHeader title="Logo" />
        <div className="flex flex-col items-center gap-4 p-5">
          <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            {hasLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/school/logo?v=${logoVer}`} alt="School logo" className="h-full w-full object-contain" />
            ) : (
              <ImageUp className="h-8 w-8 text-slate-300" />
            )}
          </div>
          <Button variant="secondary" onClick={() => input.current?.click()}>
            Upload logo
          </Button>
          <p className="text-xs text-slate-500">PNG, JPG or WEBP · max 10 MB</p>
          <input ref={input} type="file" hidden accept=".png,.jpg,.jpeg,.webp" onChange={(e) => uploadLogo(e.target.files?.[0])} />
        </div>
      </Card>
    </div>
  );
}

function Messaging() {
  const school = useProfile();
  if (!school.data) return <LoadingBlock />;
  return <MessagingForm initial={school.data} reload={school.reload} />;
}

function MessagingForm({ initial, reload }: { initial: SchoolProfile; reload: () => Promise<void> }) {
  const toast = useToast();
  const [s, setS] = useState<SchoolProfile["settings"]>(initial.settings);
  const [busy, setBusy] = useState(false);
  const p = initial.providers;

  const save = async () => {
    setBusy(true);
    try {
      await apiSend("/api/school", "PATCH", {
        settings: { sms: { enabled: s.sms.enabled, senderId: s.sms.senderId ?? "", dltEntityId: s.sms.dltEntityId ?? "" }, whatsapp: { enabled: s.whatsapp.enabled } },
      });
      toast.success("Messaging settings saved");
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {p.mode === "mock" ? (
        <Alert tone="amber" title="Test mode">
          Messages are simulated: nothing is actually sent to parents. The platform administrator turns on live sending once SMS / WhatsApp provider accounts and approved templates are ready.
        </Alert>
      ) : (
        <Alert tone="green" icon={<CheckCircle2 className="h-5 w-5" />} title="Live sending is on">
          SMS provider: {p.sms.configured ? "configured" : "not configured"} · WhatsApp provider: {p.whatsapp.configured ? "configured" : "not configured"}
        </Alert>
      )}

      <Card>
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <MessageSquareText className="h-5 w-5 text-sky-600" /> SMS
            </span>
          }
          description="India: SMS requires TRAI DLT registration — a Principal Entity ID, an approved 6-letter Sender ID and approved templates."
          actions={<Toggle label="SMS enabled" checked={s.sms.enabled} onChange={(v) => setS({ ...s, sms: { ...s.sms, enabled: v } })} />}
        />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="DLT Sender ID (header)" hint="6 capital letters, e.g. ABCSCH">
            <Input maxLength={6} value={s.sms.senderId ?? ""} onChange={(e) => setS({ ...s, sms: { ...s.sms, senderId: e.target.value.toUpperCase() } })} />
          </Field>
          <Field label="DLT Principal Entity ID" hint="From your DLT portal registration">
            <Input inputMode="numeric" value={s.sms.dltEntityId ?? ""} onChange={(e) => setS({ ...s, sms: { ...s.sms, dltEntityId: e.target.value.replace(/\D/g, "") } })} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-emerald-600" /> WhatsApp
            </span>
          }
          description="Uses the official WhatsApp Business Platform. Messages are sent with a Meta-approved template."
          actions={<Toggle label="WhatsApp enabled" checked={s.whatsapp.enabled} onChange={(v) => setS({ ...s, whatsapp: { enabled: v } })} />}
        />
        <div className="p-5 text-sm text-slate-600">Parents must have opted in to WhatsApp messages. Template names are set under Message templates.</div>
      </Card>

      <div className="flex justify-end">
        <Button loading={busy} onClick={save}>
          Save messaging settings
        </Button>
      </div>
    </div>
  );
}

const PLACEHOLDERS = ["workLabel", "className", "sectionName", "date", "workList", "workListInline", "schoolName", "studentName", "parentName"];

function Templates() {
  const toast = useToast();
  const list = useApi<{ templates: Template[]; defaults: Array<{ channel: string; name: string; body: string; paramOrder: string[]; whatsappTemplateName?: string }> }>("/api/templates");
  const [edit, setEdit] = useState<(Partial<Template> & { channel: "sms" | "whatsapp"; paramOrderText: string }) | null>(null);
  const [busy, setBusy] = useState(false);

  const startNew = (channel: "sms" | "whatsapp") => {
    const d = list.data?.defaults.find((x) => x.channel === channel);
    setEdit({ channel, name: d?.name ?? "", body: d?.body ?? "", whatsappTemplateName: d?.whatsappTemplateName, whatsappLanguage: "en", paramOrderText: d?.paramOrder.join(", ") ?? "", isDefault: true, isActive: true });
  };

  const save = async () => {
    if (!edit) return;
    setBusy(true);
    try {
      const body = {
        name: edit.name,
        channel: edit.channel,
        body: edit.body,
        dltTemplateId: edit.dltTemplateId || undefined,
        whatsappTemplateName: edit.whatsappTemplateName || undefined,
        whatsappLanguage: edit.whatsappLanguage || undefined,
        paramOrder: edit.paramOrderText.split(",").map((s) => s.trim()).filter(Boolean),
        isDefault: edit.isDefault,
        isActive: edit.isActive,
      };
      await apiSend(edit._id ? `/api/templates/${edit._id}` : "/api/templates", edit._id ? "PUT" : "POST", body);
      toast.success("Template saved");
      setEdit(null);
      await list.reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!list.data) return <LoadingBlock />;

  return (
    <div className="space-y-6">
      <Alert tone="brand" title="How templates work">
        SMS text must exactly match a template approved on your DLT portal (variables are the <code>{"{{…}}"}</code> parts). WhatsApp messages use a template approved by Meta; its body parameters
        are filled in the order below. If you don&apos;t add your own, the platform default is used.
      </Alert>
      {(["sms", "whatsapp"] as const).map((ch) => {
        const own = list.data!.templates.filter((t) => t.channel === ch);
        const def = list.data!.defaults.find((d) => d.channel === ch);
        return (
          <Card key={ch}>
            <CardHeader
              title={ch === "sms" ? "SMS templates" : "WhatsApp templates"}
              actions={
                <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => startNew(ch)}>
                  New template
                </Button>
              }
            />
            <div className="space-y-3 p-5">
              {own.length === 0 && def && (
                <div className="rounded-xl border border-dashed border-slate-300 p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <p className="font-medium text-slate-800">{def.name}</p>
                    <Badge>Platform default</Badge>
                  </div>
                  <pre className="whitespace-pre-wrap font-indic text-sm text-slate-600">{def.body}</pre>
                </div>
              )}
              {own.map((t) => (
                <div key={t._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-slate-800">{t.name}</p>
                      {t.isDefault && <Badge tone="green">In use</Badge>}
                      {!t.isActive && <Badge>Inactive</Badge>}
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="secondary" onClick={() => setEdit({ ...t, paramOrderText: t.paramOrder.join(", ") })}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 className="h-4 w-4" />}
                        aria-label="Delete template"
                        onClick={async () => {
                          try {
                            await apiSend(`/api/templates/${t._id}`, "DELETE");
                            await list.reload();
                          } catch (e) {
                            toast.error((e as Error).message);
                          }
                        }}
                      />
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap font-indic text-sm text-slate-600">{t.body}</pre>
                  <p className="mt-2 text-xs text-slate-400">
                    {t.channel === "sms" ? `DLT template ID: ${t.dltTemplateId || "not set"}` : `Meta template: ${t.whatsappTemplateName || "not set"} (${t.whatsappLanguage})`}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        );
      })}

      <Modal
        open={Boolean(edit)}
        onClose={() => setEdit(null)}
        title={edit?._id ? "Edit template" : "New template"}
        size="lg"
        footer={
          <Button loading={busy} onClick={save}>
            Save template
          </Button>
        }
      >
        {edit && (
          <div className="space-y-4">
            <Field label="Name">
              <Input value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            </Field>
            <Field label="Message text" hint={`Placeholders: ${PLACEHOLDERS.map((p) => `{{${p}}}`).join(" ")}`}>
              <Textarea rows={8} className="font-indic" value={edit.body ?? ""} onChange={(e) => setEdit({ ...edit, body: e.target.value })} />
            </Field>
            {edit.channel === "sms" ? (
              <Field label="DLT Template ID" hint="Required for live SMS in India">
                <Input inputMode="numeric" value={edit.dltTemplateId ?? ""} onChange={(e) => setEdit({ ...edit, dltTemplateId: e.target.value.replace(/\D/g, "") })} />
              </Field>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Meta template name" hint="lowercase_with_underscores">
                  <Input value={edit.whatsappTemplateName ?? ""} onChange={(e) => setEdit({ ...edit, whatsappTemplateName: e.target.value })} />
                </Field>
                <Field label="Language code" hint="e.g. en, te, hi">
                  <Input value={edit.whatsappLanguage ?? "en"} onChange={(e) => setEdit({ ...edit, whatsappLanguage: e.target.value })} />
                </Field>
              </div>
            )}
            <Field label="Variable order" hint="Placeholders in the order of the provider template's variables ({#var#} / {{1}}, {{2}}…)">
              <Input value={edit.paramOrderText} onChange={(e) => setEdit({ ...edit, paramOrderText: e.target.value })} />
            </Field>
            <div className="flex gap-6">
              <Checkbox label="Use this template" checked={Boolean(edit.isDefault)} onChange={(v) => setEdit({ ...edit, isDefault: v })} />
              <Checkbox label="Active" checked={edit.isActive !== false} onChange={(v) => setEdit({ ...edit, isActive: v })} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Account() {
  const toast = useToast();
  const { me } = useSession();
  const [f, setF] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.newPassword !== f.confirm) {
      toast.error("New passwords do not match");
      return;
    }
    setBusy(true);
    try {
      await apiSend("/api/auth/password", "POST", { currentPassword: f.currentPassword, newPassword: f.newPassword });
      toast.success("Password changed");
      setF({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="max-w-lg">
      <CardHeader title="Change password" description={me?.name} />
      <form onSubmit={save} className="space-y-4 p-5">
        <Field label="Current password">
          <Input type="password" autoComplete="current-password" required value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />
        </Field>
        <Field label="New password" hint="At least 8 characters with a letter and a number">
          <Input type="password" autoComplete="new-password" required value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
        </Field>
        <Field label="Confirm new password">
          <Input type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
        </Field>
        <Button type="submit" loading={busy}>
          Update password
        </Button>
      </form>
    </Card>
  );
}
