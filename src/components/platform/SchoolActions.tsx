"use client";

import { useState } from "react";
import { Button, ConfirmDialog, Field, Input } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { apiSend } from "@/lib/api";

type Action = "active" | "suspended" | "deactivated";
const LABELS: Record<Action, { verb: string; title: string; danger: boolean }> = {
  active: { verb: "Activate", title: "Activate school", danger: false },
  suspended: { verb: "Suspend", title: "Suspend school", danger: true },
  deactivated: { verb: "Deactivate", title: "Deactivate school", danger: true },
};

/** Approve / activate / suspend / deactivate buttons for one school. */
export function SchoolActions({ school, onChanged }: { school: { _id: string; name: string; status: string }; onChanged: () => void }) {
  const toast = useToast();
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!action) return;
    setBusy(true);
    try {
      await apiSend(`/api/platform/schools/${school._id}`, "PATCH", { status: action, reason: reason || undefined });
      toast.success(`${school.name}: ${LABELS[action].verb.toLowerCase()}d`);
      setAction(null);
      setReason("");
      onChanged();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const options: Action[] =
    school.status === "pending" ? ["active"] : school.status === "active" ? ["suspended", "deactivated"] : ["active"];

  return (
    <>
      <div className="flex justify-end gap-2">
        {options.map((a) => (
          <Button key={a} size="sm" variant={a === "active" ? (school.status === "pending" ? "success" : "secondary") : "secondary"} onClick={() => setAction(a)}>
            {a === "active" && school.status === "pending" ? "Approve" : LABELS[a].verb}
          </Button>
        ))}
      </div>
      <ConfirmDialog
        open={Boolean(action)}
        title={action ? (action === "active" && school.status === "pending" ? "Approve school" : LABELS[action].title) : ""}
        confirmLabel={action ? (action === "active" && school.status === "pending" ? "Approve" : LABELS[action].verb) : ""}
        danger={action ? LABELS[action].danger : false}
        loading={busy}
        onClose={() => setAction(null)}
        onConfirm={run}
        message={
          <div className="space-y-3">
            <p>
              {action === "active"
                ? `${school.name} will be able to sign in and send parent messages.`
                : `Users of ${school.name} will be signed out and no messages will be sent.`}
            </p>
            {action !== "active" && (
              <Field label="Reason (optional)">
                <Input value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
            )}
          </div>
        }
      />
    </>
  );
}
