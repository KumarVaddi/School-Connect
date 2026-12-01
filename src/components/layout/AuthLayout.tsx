import Link from "next/link";
import { MessageSquareText } from "lucide-react";

export function AuthLayout({ title, subtitle, children, wide }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen">
      <div className="relative hidden w-[42%] overflow-hidden bg-slate-900 p-10 text-white lg:flex lg:flex-col">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-violet-600/30 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
            <MessageSquareText className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold">SchoolConnect</span>
        </Link>
        <div className="relative mt-auto">
          <p className="text-3xl font-semibold leading-tight">Daily homework, delivered to every parent&apos;s phone.</p>
          <p className="mt-4 text-slate-300">Publish once. SchoolConnect sends SMS or WhatsApp to every parent of the class and tracks delivery for you.</p>
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className={wide ? "w-full max-w-2xl" : "w-full max-w-sm"}>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
