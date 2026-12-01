"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpenCheck,
  Building2,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  School,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { apiSend } from "@/lib/api";
import { cn } from "@/lib/format";
import { useLocalFlag } from "@/lib/hooks";
import type { Role } from "@/lib/types";
import { useSession } from "./Session";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; roles: Role[]; exact?: boolean };

const NAV: NavItem[] = [
  { href: "/platform", label: "Overview", icon: LayoutDashboard, roles: ["super_admin"], exact: true },
  { href: "/platform/schools", label: "Schools", icon: Building2, roles: ["super_admin"] },

  { href: "/school", label: "Dashboard", icon: LayoutDashboard, roles: ["school_admin", "teacher"], exact: true },
  { href: "/school/daily-work", label: "Daily Work", icon: BookOpenCheck, roles: ["school_admin", "teacher"] },
  { href: "/school/students", label: "Students", icon: GraduationCap, roles: ["school_admin", "teacher"] },
  { href: "/school/teachers", label: "Teachers", icon: Users, roles: ["school_admin"] },
  { href: "/school/academics", label: "Classes & Subjects", icon: ClipboardList, roles: ["school_admin"] },
  { href: "/school/notifications", label: "Parent Messages", icon: MessageSquareText, roles: ["school_admin"] },
  { href: "/school/audit-logs", label: "Activity Log", icon: History, roles: ["school_admin"] },
  { href: "/school/settings", label: "Settings", icon: Settings, roles: ["school_admin", "teacher"] },
];

const ROLE_LABEL: Record<Role, string> = { super_admin: "Platform Admin", school_admin: "School Admin", teacher: "Teacher" };

export function AppShell({ children }: { children: React.ReactNode }) {
  const { me } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useLocalFlag("sidebar-collapsed");
  // The mobile drawer is open only for the page it was opened on, so navigating closes it.
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const mobileOpen = drawerPath === pathname;
  const setMobileOpen = (open: boolean) => setDrawerPath(open ? pathname : null);

  const toggle = () => setCollapsed(!collapsed);

  const logout = async () => {
    await apiSend("/api/auth/logout", "POST").catch(() => {});
    router.replace("/login");
  };

  const items = NAV.filter((n) => me && n.roles.includes(me.role));
  const isActive = (n: NavItem) => (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + "/"));
  const title = me?.role === "super_admin" ? "SchoolConnect" : (me?.school?.name ?? "SchoolConnect");

  const sidebar = (mobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center gap-3 border-b border-white/10 px-4", collapsed && !mobile && "justify-center px-2")}>
        {me?.school?.hasLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/api/school/logo" alt="" className="h-9 w-9 shrink-0 rounded-xl bg-white object-contain p-0.5" />
        ) : (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white">
            {me?.role === "super_admin" ? <ShieldCheck className="h-5 w-5" /> : <School className="h-5 w-5" />}
          </div>
        )}
        {(!collapsed || mobile) && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{title}</p>
            <p className="truncate text-xs text-slate-400">{me ? ROLE_LABEL[me.role] : " "}</p>
          </div>
        )}
        {mobile && (
          <button className="ml-auto text-slate-400" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((n) => {
          const active = isActive(n);
          return (
            <Link
              key={n.href}
              href={n.href}
              title={collapsed && !mobile ? n.label : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-100",
                collapsed && !mobile && "justify-center px-2",
              )}
            >
              <n.icon className={cn("h-5 w-5 shrink-0", active ? "text-brand-200" : "text-slate-500 group-hover:text-slate-300")} />
              {(!collapsed || mobile) && <span className="truncate">{n.label}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button
          onClick={logout}
          className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-slate-100", collapsed && !mobile && "justify-center px-2")}
          title="Sign out"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {(!collapsed || mobile) && "Sign out"}
        </button>
        {!mobile && (
          <button onClick={toggle} className="mt-1 hidden w-full items-center justify-center rounded-xl py-2 text-slate-500 hover:bg-white/5 hover:text-slate-300 lg:flex" aria-label="Toggle sidebar">
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className={cn("fixed inset-y-0 left-0 z-30 hidden bg-slate-900 transition-[width] duration-200 lg:block", collapsed ? "w-[76px]" : "w-64")}>{sidebar(false)}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="animate-fade-in absolute inset-y-0 left-0 w-72 bg-slate-900">{sidebar(true)}</aside>
        </div>
      )}

      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-64")}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          {me && (
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-slate-800">{me.name}</p>
                <p className="text-xs text-slate-500">{ROLE_LABEL[me.role]}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                {me.name
                  .replace(/[^\p{L}\s]/gu, "")
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </div>
            </div>
          )}
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
