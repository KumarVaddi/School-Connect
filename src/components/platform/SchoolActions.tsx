"use client";

import { useState } from "react";
import { Button, ConfirmDialog, Field, Input, Textarea } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { apiSend } from "@/lib/api";

type Action = "active" | "rejected" | "suspended" | "deactivated";
const LABELS: Record<Action, { verb: string; past: string; title: string; danger: boolean }> = {
  active: { verb: "Activate", past: "activated", title: "Activate school", danger: false },
  rejected: { verb: "Reject", past: "rejected", title: "Reject registration", danger: true },
  suspended: { verb: "Suspend", past: "suspended", title: "Suspend school", danger: true },
  deactivated: { verb: "Deactivate", past: "deactivated", title: "Deactivate school", danger: true },
};

/**
 * Approve / reject / activate / suspend / deactivate buttons for one school.
 * `onApproved` fires after a pending or rejected school is approved, so the
 * caller can continue straight into creating its admin.
 */
export function SchoolActions({
  school,
  onChanged,
  onApproved,
}: {
  school: { _id: string; name: string; status: string };
  onChanged: () => void;
  onApproved?: () => void;
}) {
  const toast = useToast();
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const approving = action === "active" && (school.status === "pending" || school.status === "rejected");
  const reasonRequired = action === "rejected";

  const run = async () => {
    if (!action) return;
    if (reasonRequired && !reason.trim()) return toast.error("Give a reason so the school knows what to fix");
    setBusy(true);
    try {
      await apiSend(`/api/platform/schools/${school._id}`, "PATCH", { status: action, reason: reason.trim() || undefined });
      toast.success(`${school.name} ${approving ? "approved" : LABELS[action].past}`);
      setAction(null);
      setReason("");
      onChanged();
      if (approving) onApproved?.();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const options: Action[] =
    school.status === "pending" ? ["active", "rejected"] : school.status === "active" ? ["suspended", "deactivated"] : ["active"];
  const label = (a: Action) => (a === "active" && (school.status === "pending" || school.status === "rejected") ? "Approve" : LABELS[a].verb);

  return (
    <>
      <div className="flex justify-end gap-2">
        {options.map((a) => (
          <Button
            key={a}
            size="sm"
            variant={a === "active" && school.status === "pending" ? "success" : a === "rejected" ? "ghost" : "secondary"}
            className={a === "rejected" ? "text-rose-600 hover:bg-rose-50" : undefined}
            onClick={() => setAction(a)}
          >
            {label(a)}
          </Button>
        ))}
      </div>
      <ConfirmDialog
        open={Boolean(action)}
        title={action ? (approving ? "Approve school" : LABELS[action].title) : ""}
        confirmLabel={action ? label(action) : ""}
        danger={action ? LABELS[action].danger : false}
        loading={busy}
        onClose={() => setAction(null)}
        onConfirm={run}
        message={
          <div className="space-y-3">
            <p>
              {approving
                ? `${school.name} will be activated. Next you'll create its school admin account.`
                : action === "rejected"
                  ? `${school.name} will not be able to use the platform. The reason is kept on record.`
                  : action === "active"
                    ? `${school.name} will be able to sign in and send parent messages.`
                    : `Users of ${school.name} will be signed out and no messages will be sent.`}
            </p>
            {action && action !== "active" && (
              <Field label={reasonRequired ? "Reason" : "Reason (optional)"} required={reasonRequired}>
                {reasonRequired ? (
                  <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Could not verify the school's registration details" />
                ) : (
                  <Input value={reason} onChange={(e) => setReason(e.target.value)} />
                )}
              </Field>
            )}
          </div>
        }
      />
    </>
  );
}
