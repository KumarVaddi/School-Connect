"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input } from "@/components/ui";
import { apiSend } from "@/lib/api";
import type { Role } from "@/lib/types";

const DEMO_ACCOUNTS = [
  { label: "Platform admin", email: "superadmin@schoolconnect.test", password: "Admin@1234" },
  { label: "School admin", email: "admin@abcschool.test", password: "School@1234" },
  { label: "Teacher", email: "lakshmi@abcschool.test", password: "Teacher@1234" },
];

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { user } = await apiSend<{ user: { role: Role; mustChangePassword?: boolean } }>("/api/auth/login", "POST", { email, password });
      const home = user.role === "super_admin" ? "/platform" : "/school";
      const next = sp.get("next");
      const safeNext = next && next.startsWith(home) && !next.startsWith("//") ? next : home;
      router.replace(user.mustChangePassword ? `/change-password?next=${encodeURIComponent(safeNext)}` : safeNext);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert tone="red">{error}</Alert>}
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.com" />
        </Field>
        <Field label="Password">
          <div className="relative">
            <Input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Sign in
        </Button>
      </form>
      {process.env.NODE_ENV !== "production" && (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-4">
          <p className="mb-2 text-xs font-medium text-slate-600">Demo accounts (development only). Click to fill in.</p>
          <div className="grid gap-1.5">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => {
                  setEmail(a.email);
                  setPassword(a.password);
                }}
                className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"
              >
                <span className="font-medium">{a.label}</span>
                <span className="truncate">{a.email}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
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
    </AuthLayout>
  );
}
