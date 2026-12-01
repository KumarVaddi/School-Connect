"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input, LinkButton } from "@/components/ui";
import { apiSend } from "@/lib/api";

const empty = {
  schoolName: "",
  schoolEmail: "",
  schoolPhone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  adminName: "",
  adminEmail: "",
  password: "",
};

export default function RegisterPage() {
  const [f, setF] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiSend("/api/auth/register-school", "POST", f);
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthLayout title="Registration received">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <p className="mt-3 font-medium text-emerald-900">Thank you! {f.schoolName} has been registered.</p>
          <p className="mt-1 text-sm text-emerald-800">Our team will review and activate your account shortly. You can sign in with {f.adminEmail} once approved.</p>
        </div>
        <LinkButton href="/login" variant="secondary" className="mt-6 w-full">
          Go to sign in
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
          Already registered?{" "}
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-6">
        {error && <Alert tone="red">{error}</Alert>}
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-slate-900">School details</legend>
          <Field label="School name" required className="sm:col-span-2">
            <Input required value={f.schoolName} onChange={set("schoolName")} placeholder="ABC School" />
          </Field>
          <Field label="School email" required>
            <Input type="email" required value={f.schoolEmail} onChange={set("schoolEmail")} />
          </Field>
          <Field label="School mobile number" required hint="10-digit mobile number">
            <Input type="tel" required value={f.schoolPhone} onChange={set("schoolPhone")} placeholder="98765 43210" />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <Input value={f.address} onChange={set("address")} />
          </Field>
          <Field label="City" required>
            <Input required value={f.city} onChange={set("city")} />
          </Field>
          <Field label="State" required>
            <Input required value={f.state} onChange={set("state")} />
          </Field>
          <Field label="Pincode">
            <Input inputMode="numeric" maxLength={6} value={f.pincode} onChange={set("pincode")} />
          </Field>
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-sm font-semibold text-slate-900">School admin account</legend>
          <Field label="Your name" required>
            <Input required value={f.adminName} onChange={set("adminName")} />
          </Field>
          <Field label="Your email (used to sign in)" required>
            <Input type="email" required value={f.adminEmail} onChange={set("adminEmail")} />
          </Field>
          <Field label="Password" required hint="At least 8 characters, with a letter and a number" className="sm:col-span-2">
            <Input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set("password")} />
          </Field>
        </fieldset>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Register school
        </Button>
      </form>
    </AuthLayout>
  );
}
