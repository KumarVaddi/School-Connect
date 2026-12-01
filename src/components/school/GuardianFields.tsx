"use client";

import { Checkbox, Field, Input, Select } from "@/components/ui";

export interface GuardianDraft {
  name: string;
  relation: "father" | "mother" | "guardian" | "other";
  phone: string;
  alternatePhone: string;
  email: string;
  consent: boolean;
  sms: boolean;
  whatsapp: boolean;
}

export const emptyGuardian = (relation: GuardianDraft["relation"] = "father"): GuardianDraft => ({
  name: "",
  relation,
  phone: "",
  alternatePhone: "",
  email: "",
  consent: true,
  sms: true,
  whatsapp: true,
});

export function guardianPayload(g: GuardianDraft, isPrimary?: boolean) {
  return {
    name: g.name,
    relation: g.relation,
    phone: g.phone,
    alternatePhone: g.alternatePhone || undefined,
    email: g.email || undefined,
    isPrimary,
    preference: {
      consentStatus: g.consent ? "granted" : "pending",
      consentSource: "admission_form",
      channels: { sms: g.sms, whatsapp: g.whatsapp },
    },
  };
}

/** Parent/guardian inputs + consent capture, reused by add-student and add-guardian. */
export function GuardianFields({ value, onChange, showConsent = true }: { value: GuardianDraft; onChange: (v: GuardianDraft) => void; showConsent?: boolean }) {
  const set = <K extends keyof GuardianDraft>(k: K, v: GuardianDraft[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Parent / guardian name" required>
        <Input required value={value.name} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field label="Relation">
        <Select value={value.relation} onChange={(e) => set("relation", e.target.value as GuardianDraft["relation"])}>
          <option value="father">Father</option>
          <option value="mother">Mother</option>
          <option value="guardian">Guardian</option>
          <option value="other">Other</option>
        </Select>
      </Field>
      <Field label="Mobile number" required hint="10-digit Indian mobile number">
        <Input type="tel" inputMode="tel" required value={value.phone} onChange={(e) => set("phone", e.target.value)} placeholder="98765 43210" />
      </Field>
      <Field label="Alternate mobile">
        <Input type="tel" inputMode="tel" value={value.alternatePhone} onChange={(e) => set("alternatePhone", e.target.value)} />
      </Field>
      <Field label="Email" className="sm:col-span-2">
        <Input type="email" value={value.email} onChange={(e) => set("email", e.target.value)} />
      </Field>
      {showConsent && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:col-span-2">
          <Checkbox
            label="Parent has agreed to receive homework messages"
            description="Required before any SMS/WhatsApp is sent. Record consent only if the parent agreed (e.g. on the admission form)."
            checked={value.consent}
            onChange={(v) => set("consent", v)}
          />
          <div className="flex flex-wrap gap-6 pl-6">
            <Checkbox label="SMS" checked={value.sms} onChange={(v) => set("sms", v)} disabled={!value.consent} />
            <Checkbox label="WhatsApp" checked={value.whatsapp} onChange={(v) => set("whatsapp", v)} disabled={!value.consent} />
          </div>
        </div>
      )}
    </div>
  );
}
