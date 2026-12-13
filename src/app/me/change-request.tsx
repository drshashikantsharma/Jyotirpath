"use client";
import { useActionState, useState } from "react";
import { requestChange } from "@/app/actions/consult";

export function ChangeRequest({ id, pending }: { id: string; pending?: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, busy] = useActionState(requestChange, {});
  if (pending || state.done) return <p className="text-sm text-muted">Change requested{pending ? ` (${pending})` : ""}. You&apos;ll hear back soon.</p>;
  if (!open) return <button type="button" className="text-sm text-muted underline" onClick={() => setOpen(true)}>Need to reschedule or cancel?</button>;
  return (
    <form action={action} className="space-y-2 rounded-lg bg-paper p-3">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-1"><input type="radio" name="kind" value="reschedule" defaultChecked /> Reschedule</label>
        <label className="flex items-center gap-1"><input type="radio" name="kind" value="cancel" /> Cancel</label>
      </div>
      <textarea className="input min-h-16 text-sm" name="message" placeholder="Preferred new times, or the reason" maxLength={500} />
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn !py-1.5 text-sm" disabled={busy}>Send request</button>
    </form>
  );
}
