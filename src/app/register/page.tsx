"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, ClipboardCheck, ShieldCheck, UserRound } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input, LinkButton } from "@/components/ui";
import { apiSend } from "@/lib/api";
import { cn } from "@/lib/format";

const empty = {
  schoolName: "",
  schoolEmail: "",
  schoolPhone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
};
type Form = typeof empty;

const STEPS = [
  { label: "School", icon: Building2 },
  { label: "Contact", icon: UserRound },
  { label: "Review", icon: ClipboardCheck },
];

export default function RegisterPage() {
  const [f, setF] = useState<Form>(empty);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // Earlier steps advance; native validation already checked the visible fields.
    if (step < STEPS.length - 1) return setStep(step + 1);
    setLoading(true);
    try {
      await apiSend("/api/auth/register-school", "POST", { ...f, contactPhone: f.contactPhone || undefined });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthLayout title="Request submitted">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-white p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="mt-4 text-lg font-semibold text-slate-900">{f.schoolName} is in the review queue</p>
          <p className="mt-1.5 text-sm leading-6 text-slate-600">
            Our team verifies every school. Once approved, we&apos;ll create your admin account and send sign-in details to <span className="font-medium text-slate-900">{f.contactEmail}</span>.
          </p>
        </div>
        <ol className="mt-6 space-y-3 text-sm">
          {["Registration received", "Platform team reviews your school", "Admin account created for you", "Add teachers, classes and students"].map((t, i) => (
            <li key={t} className="flex items-center gap-3">
              <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold", i === 0 ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500")}>
                {i === 0 ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={i === 0 ? "text-slate-900" : "text-slate-500"}>{t}</span>
            </li>
          ))}
        </ol>
        <LinkButton href="/" variant="secondary" className="mt-8 w-full">
          Back to home
        </LinkButton>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      wide
      title="Register your school"
      subtitle={
        <>
          Already approved?{" "}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <ol className="mb-8 flex items-center gap-2" aria-label="Registration progress">
        {STEPS.map((s, i) => (
          <li key={s.label} className="flex flex-1 items-center gap-2">
            <div className={cn("flex items-center gap-2 text-sm font-medium", i <= step ? "text-slate-900" : "text-slate-400")} aria-current={i === step ? "step" : undefined}>
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset transition",
                  i < step && "bg-brand-600 text-white ring-brand-600",
                  i === step && "bg-brand-50 text-brand-700 ring-brand-300",
                  i > step && "bg-white text-slate-400 ring-slate-200",
                )}
              >
                {i < step ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
            {i < STEPS.length - 1 && <div className={cn("h-px flex-1 transition", i < step ? "bg-brand-500" : "bg-slate-200")} />}
          </li>
        ))}
      </ol>

      <form onSubmit={submit} className="space-y-6">
        {error && <Alert tone="red">{error}</Alert>}

        {step === 0 && (
          <div className="animate-fade-in grid gap-4 sm:grid-cols-2">
            <Field label="School name" required className="sm:col-span-2">
              <Input required minLength={3} value={f.schoolName} onChange={set("schoolName")} placeholder="ABC High School" autoFocus />
            </Field>
            <Field label="School email" required>
              <Input type="email" required value={f.schoolEmail} onChange={set("schoolEmail")} placeholder="office@abcschool.in" />
            </Field>
            <Field label="School mobile number" required hint="10-digit mobile number">
              <Input type="tel" required value={f.schoolPhone} onChange={set("schoolPhone")} placeholder="98765 43210" />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <Input value={f.address} onChange={set("address")} placeholder="Street, area" />
            </Field>
            <Field label="City" required>
              <Input required minLength={2} value={f.city} onChange={set("city")} />
            </Field>
            <Field label="State" required>
              <Input required minLength={2} value={f.state} onChange={set("state")} />
            </Field>
            <Field label="Pincode">
              <Input inputMode="numeric" pattern="\d{6}" maxLength={6} value={f.pincode} onChange={set("pincode")} />
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-in space-y-4">
            <p className="text-sm text-slate-500">Who should we contact about this registration? This person usually becomes the school admin.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required className="sm:col-span-2">
                <Input required minLength={2} value={f.contactName} onChange={set("contactName")} placeholder="Principal or administrator" autoFocus />
              </Field>
              <Field label="Email" required hint="Sign-in details are sent here after approval">
                <Input type="email" required value={f.contactEmail} onChange={set("contactEmail")} />
              </Field>
              <Field label="Mobile number">
                <Input type="tel" value={f.contactPhone} onChange={set("contactPhone")} placeholder="98765 43210" />
              </Field>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in space-y-4">
            <ReviewBlock
              title="School"
              onEdit={() => setStep(0)}
              rows={[
                ["Name", f.schoolName],
                ["Email", f.schoolEmail],
                ["Mobile", f.schoolPhone],
                ["Location", [f.address, f.city, f.state, f.pincode].filter(Boolean).join(", ")],
              ]}
            />
            <ReviewBlock
              title="Contact person"
              onEdit={() => setStep(1)}
              rows={[
                ["Name", f.contactName],
                ["Email", f.contactEmail],
                ["Mobile", f.contactPhone || "—"],
              ]}
            />
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              Every school is verified by our platform team before it can message parents. This usually takes one working day.
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-2">
          {step > 0 && (
            <Button type="button" variant="secondary" size="lg" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setStep(step - 1)}>
              Back
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1" loading={loading}>
            {step < STEPS.length - 1 ? (
              <>
                Continue <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              "Submit for approval"
            )}
          </Button>
        </div>
      </form>
    </AuthLayout>
  );
}

function ReviewBlock({ title, rows, onEdit }: { title: string; rows: Array<[string, string]>; onEdit: () => void }) {
  return (
    <div className="rounded-xl border border-slate-200">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <button type="button" onClick={onEdit} className="text-sm font-medium text-brand-600 hover:underline">
          Edit
        </button>
      </div>
      <dl className="grid gap-x-4 gap-y-2 p-4 text-sm sm:grid-cols-[120px_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-slate-500">{k}</dt>
            <dd className="break-words text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
