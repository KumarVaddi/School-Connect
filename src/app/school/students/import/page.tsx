"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { Alert, Button, Card, CardHeader, LinkButton, PageHeader, Table, Td, Th } from "@/components/ui";
import { apiUpload } from "@/lib/api";

interface Result {
  totalRows: number;
  created: number;
  errors: Array<{ row: number; message: string }>;
  dryRun: boolean;
}

export default function ImportStudentsPage() {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState<"check" | "import" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const send = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(dryRun ? "check" : "import");
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("dryRun", String(dryRun));
    try {
      setResult(await apiUpload<Result>("/api/students/import", fd));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader title="Import students from Excel" back="/school/students" />
      <div className="mx-auto max-w-3xl space-y-6">
        <Card>
          <CardHeader title="Step 1 · Download the template" description="It lists your classes and sections on a second sheet. Keep the column headings unchanged." />
          <div className="p-5">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- file download, not a page */}
            <a href="/api/students/import" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Download className="h-4 w-4" /> Download template (.xlsx)
            </a>
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
              <li>Required: Admission No, Student Name, Class, Section, Parent Name, Parent Mobile.</li>
              <li>Class and Section must match exactly (e.g. &quot;1st Class&quot;, &quot;A&quot;).</li>
              <li>Mobile numbers: 10 digits, with or without +91.</li>
              <li>Write &quot;yes&quot; under Consent only if the parent agreed to receive messages.</li>
            </ul>
          </div>
        </Card>

        <Card>
          <CardHeader title="Step 2 · Upload and check" description="We check every row first. Nothing is saved until you click Import." />
          <div className="space-y-4 p-5">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 px-6 py-10 text-center hover:border-brand-400 hover:bg-brand-50/40"
            >
              <FileSpreadsheet className="h-8 w-8 text-slate-400" />
              <span className="text-sm font-medium text-slate-700">{file ? file.name : "Click to choose the filled Excel file"}</span>
              <span className="text-xs text-slate-500">.xlsx up to 5 MB, max 5000 students</span>
            </button>
            <input
              ref={input}
              type="file"
              hidden
              accept=".xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
              }}
            />
            {error && <Alert tone="red">{error}</Alert>}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={!file} loading={busy === "check"} onClick={() => send(true)}>
                Check file
              </Button>
              <Button disabled={!file || !result?.dryRun || result.created === 0} loading={busy === "import"} icon={<Upload className="h-4 w-4" />} onClick={() => send(false)}>
                Import {result?.dryRun && result.created ? `${result.created} valid students` : ""}
              </Button>
            </div>
          </div>
        </Card>

        {result && (
          <Card>
            <CardHeader title={result.dryRun ? "Check result" : "Import complete"} />
            <div className="space-y-4 p-5">
              {result.dryRun ? (
                <Alert tone={result.errors.length ? "amber" : "green"}>
                  {result.totalRows} row(s) found · {result.created} ready to import · {result.errors.length} with errors.
                  {result.errors.length > 0 && " Rows with errors will be skipped — fix them and import again later."}
                </Alert>
              ) : (
                <Alert tone="green" icon={<CheckCircle2 className="h-5 w-5" />}>
                  {result.created} student(s) imported. {result.errors.length ? `${result.errors.length} row(s) skipped.` : ""}
                </Alert>
              )}
              {result.errors.length > 0 && (
                <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
                  <Table>
                    <thead>
                      <tr>
                        <Th className="w-20">Row</Th>
                        <Th>Problem</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.errors.map((e, i) => (
                        <tr key={i}>
                          <Td className="tabular-nums">{e.row}</Td>
                          <Td className="text-rose-700">{e.message}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
              {!result.dryRun && <LinkButton href="/school/students">View students</LinkButton>}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
