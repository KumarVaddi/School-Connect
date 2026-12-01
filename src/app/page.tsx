import Link from "next/link";
import { BellRing, BookOpenCheck, Building2, CheckCircle2, MessageSquareText, ShieldCheck } from "lucide-react";

const features = [
  { icon: BookOpenCheck, title: "Daily work in one screen", text: "Teachers add homework and classwork for every subject in a single form, with attachments." },
  { icon: BellRing, title: "Parents notified automatically", text: "One click sends SMS or WhatsApp to every parent of the class, with delivery tracking." },
  { icon: ShieldCheck, title: "Consent built in", text: "Messages only go to parents who have opted in. Opt-outs are respected instantly." },
  { icon: Building2, title: "Made for many schools", text: "Each school's data is fully isolated. Hundreds of schools on one platform." },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-brand-50/40 to-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white">
            <MessageSquareText className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold text-slate-900">SchoolConnect</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
            Sign in
          </Link>
          <Link href="/register" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-700">
            Register your school
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 text-center sm:pt-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-700">
          <CheckCircle2 className="h-3.5 w-3.5" /> SMS (DLT-ready) &amp; WhatsApp Business Platform
        </span>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Tell every parent today&apos;s homework — <span className="text-brand-600">in one click.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          SchoolConnect helps schools publish daily homework and classwork and automatically notifies parents. No more calling or messaging each parent.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/register" className="rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
            Get started — it&apos;s free to try
          </Link>
          <Link href="/login" className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Sign in
          </Link>
        </div>

        <div className="mx-auto mt-14 max-w-xl rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xl shadow-slate-200/60">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">Message parents receive</p>
          <pre className="whitespace-pre-wrap font-indic text-sm leading-relaxed text-slate-700">
            {`Dear Parent,
Today's homework for 1st Class - Section A (01-12-2026):
Telugu: Write letters from అ to అః, 2 times.
English: Write A to Z, 2 times.
Mathematics: Complete textbook page 25.
Social: Read lesson 2.
Regards,
ABC School.`}
          </pre>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <f.icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold text-slate-900">{f.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
