"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input } from "@/components/ui";
import { apiGet, apiSend } from "@/lib/api";
import type { Me } from "@/lib/types";

function ChangePasswordForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [f, setF] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.newPassword !== f.confirm) return setError("New passwords do not match");
    if (f.newPassword === f.currentPassword) return setError("Choose a password different from the temporary one");
    setLoading(true);
    setError(null);
    try {
      await apiSend("/api/auth/password", "POST", { currentPassword: f.currentPassword, newPassword: f.newPassword });
      const me = await apiGet<Me>("/api/auth/me");
      const home = me.role === "super_admin" ? "/platform" : "/school";
      const next = sp.get("next");
      router.replace(next && next.startsWith(home) && !next.startsWith("//") ? next : home);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Alert tone="brand" icon={<KeyRound className="h-5 w-5" />} title="One quick step">
        You signed in with a temporary password. Choose your own to continue.
      </Alert>
      {error && <Alert tone="red">{error}</Alert>}
      <Field label="Temporary password">
        <Input type="password" autoComplete="current-password" required value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} autoFocus />
      </Field>
      <Field label="New password" hint="At least 8 characters with a letter and a number">
        <Input type="password" autoComplete="new-password" required minLength={8} value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
      </Field>
      <Field label="Confirm new password">
        <Input type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Set password and continue
      </Button>
    </form>
  );
}

export default function ChangePasswordPage() {
  return (
    <AuthLayout title="Set your password" subtitle="Keep your school's data safe with a password only you know.">
      <Suspense>
        <ChangePasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
