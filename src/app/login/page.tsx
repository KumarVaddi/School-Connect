"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input } from "@/components/ui";
import { apiSend } from "@/lib/api";
import type { Role } from "@/lib/types";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = await apiSend<{ user: { role: Role } }>("/api/auth/login", "POST", { email, password });
      const home = user.role === "super_admin" ? "/platform" : "/school";
      const next = sp.get("next");
      const safeNext = next && next.startsWith(home) && !next.startsWith("//") ? next : home;
      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert tone="red">{error}</Alert>}
      <Field label="Email">
        <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.com" />
      </Field>
      <Field label="Password">
        <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Button type="submit" className="w-full" size="lg" loading={loading}>
        Sign in
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle={
        <>
          New school?{" "}
          <Link href="/register" className="font-medium text-brand-600 hover:underline">
            Register here
          </Link>
        </>
      }
    >
      <Suspense>
        <LoginForm />
      </Suspense>
      {process.env.NODE_ENV !== "production" && (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
          <p className="mb-1.5 font-medium text-slate-600">Demo accounts (development only)</p>
          <p>Platform: superadmin@schoolconnect.test / Admin@1234</p>
          <p>School admin: admin@abcschool.test / School@1234</p>
          <p>Teacher: lakshmi@abcschool.test / Teacher@1234</p>
        </div>
      )}
    </AuthLayout>
  );
}
