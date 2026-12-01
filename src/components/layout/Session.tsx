"use client";

import { createContext, useContext } from "react";
import { useApi } from "@/lib/hooks";
import type { Me } from "@/lib/types";

const SessionCtx = createContext<{ me: Me | undefined; loading: boolean }>({ me: undefined, loading: true });

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { data, loading } = useApi<Me>("/api/auth/me");
  return <SessionCtx.Provider value={{ me: data, loading }}>{children}</SessionCtx.Provider>;
}

export const useSession = () => useContext(SessionCtx);

/** Renders children only for the given roles. */
export function RoleGate({ roles, children, fallback = null }: { roles: Me["role"][]; children: React.ReactNode; fallback?: React.ReactNode }) {
  const { me } = useSession();
  if (!me || !roles.includes(me.role)) return <>{fallback}</>;
  return <>{children}</>;
}
