"use client";

import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Alert, Button, Field, Input, Modal } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { apiSend } from "@/lib/api";

export interface IssuedCredentials {
  name: string;
  email: string;
  tempPassword: string;
}

/** One-time display of a temporary password, with a copy-ready sign-in message. */
export function CredentialsCard({ creds }: { creds: IssuedCredentials }) {
  const [copied, setCopied] = useState(false);
  const message = `Hello ${creds.name}, your SchoolConnect admin account is ready.\nSign in: ${typeof window !== "undefined" ? window.location.origin : ""}/login\nEmail: ${creds.email}\nTemporary password: ${creds.tempPassword}\nYou'll be asked to set your own password at first sign-in.`;
  const copy = async () => {
    await navigator.clipboard.writeText(message).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="space-y-4">
      <Alert tone="amber" icon={<KeyRound className="h-5 w-5" />} title="Shown only once">
        Share these details with the admin now. The password must be changed at first sign-in.
      </Alert>
      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
        <Row label="Email" value={creds.email} />
        <Row label="Temporary password" value={<code className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[13px] text-slate-900">{creds.tempPassword}</code>} />
      </dl>
      <Button variant="secondary" className="w-full" onClick={copy} icon={copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}>
        {copied ? "Copied" : "Copy sign-in message"}
      </Button>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="truncate font-medium text-slate-900">{value}</dd>
    </div>
  );
}

/** Super admin creates a school admin; prefilled from the registration's contact person. */
export function CreateAdminDialog({
  school,
  onClose,
  onCreated,
}: {
  school: { _id: string; name: string; contactPerson?: string; contactEmail?: string; contactPhone?: string } | null;
  onClose: () => void;
  onCreated: () => void;
}) {
  const toast = useToast();
  const [f, setF] = useState({ name: "", email: "", phone: "" });
  const [forId, setForId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [creds, setCreds] = useState<IssuedCredentials | null>(null);

  // Prefill once per school opened (state reset during render, not in an effect).
  if (school && forId !== school._id) {
    setForId(school._id);
    setF({ name: school.contactPerson ?? "", email: school.contactEmail ?? "", phone: school.contactPhone ?? "" });
    setCreds(null);
  }

  const close = () => {
    setForId(null);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!school) return;
    setBusy(true);
    try {
      const res = await apiSend<IssuedCredentials>(`/api/platform/schools/${school._id}/admins`, "POST", { ...f, phone: f.phone || undefined });
      setCreds(res);
      onCreated();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(school)}
      onClose={close}
      title={creds ? "Admin account created" : "Create school admin"}
      description={school?.name}
      footer={
        creds ? (
          <Button onClick={close}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              Later
            </Button>
            <Button type="submit" form="create-admin" loading={busy}>
              Create admin
            </Button>
          </>
        )
      }
    >
      {creds ? (
        <CredentialsCard creds={creds} />
      ) : (
        <form id="create-admin" onSubmit={submit} className="space-y-4">
          <p className="text-sm text-slate-500">This person manages the school: teachers, classes, class teachers and reports. A temporary password is generated for them.</p>
          <Field label="Full name" required>
            <Input required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus />
          </Field>
          <Field label="Email (used to sign in)" required>
            <Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          </Field>
          <Field label="Mobile number">
            <Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </Field>
        </form>
      )}
    </Modal>
  );
}
