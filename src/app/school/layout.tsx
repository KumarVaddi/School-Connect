"use client";

import { AppShell } from "@/components/layout/AppShell";
import { SessionProvider } from "@/components/layout/Session";

export default function SchoolLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
