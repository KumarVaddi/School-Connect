"use client";

import { useRef, useState } from "react";
import { FileText, Image as ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { apiUpload } from "@/lib/api";
import { fmtBytes } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import type { Attachment } from "@/lib/types";

export function AttachmentChip({ a, onRemove }: { a: Attachment; onRemove?: () => void }) {
  const Icon = a.mimeType.startsWith("image/") ? ImageIcon : FileText;
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-2 pr-1 text-xs text-slate-700">
      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <a href={`/api/files/${a.key}?name=${encodeURIComponent(a.name)}`} target="_blank" rel="noreferrer" className="truncate hover:text-brand-600 hover:underline">
        {a.name}
      </a>
      <span className="shrink-0 text-slate-400">{fmtBytes(a.size)}</span>
      {onRemove && (
        <button type="button" onClick={onRemove} className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600" aria-label={`Remove ${a.name}`}>
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </span>
  );
}

/** Upload PDFs / images / Word docs; validated again on the server. */
export function AttachmentPicker({ value, onChange, max = 5, label = "Attach file" }: { value: Attachment[]; onChange: (v: Attachment[]) => void; max?: number; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const added: Attachment[] = [];
    for (const file of Array.from(files).slice(0, max - value.length)) {
      const fd = new FormData();
      fd.append("file", file);
      try {
        added.push(await apiUpload<Attachment>("/api/uploads", fd));
      } catch (e) {
        toast.error(`${file.name}: ${(e as Error).message}`);
      }
    }
    onChange([...value, ...added]);
    setBusy(false);
    if (input.current) input.current.value = "";
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((a, i) => (
        <AttachmentChip key={a.key} a={a} onRemove={() => onChange(value.filter((_, j) => j !== i))} />
      ))}
      {value.length < max && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500 hover:border-brand-400 hover:text-brand-600"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
          {label}
        </button>
      )}
      <input ref={input} type="file" multiple hidden accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" onChange={(e) => onFiles(e.target.files)} />
    </div>
  );
}
