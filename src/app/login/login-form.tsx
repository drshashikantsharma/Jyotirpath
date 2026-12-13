"use client";
import { useActionState } from "react";
import { otpAction, type OtpState } from "@/app/actions/auth";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<OtpState, FormData>(otpAction, { step: "phone" });
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="phone">Mobile number</label>
        <input
          className="input"
          id="phone"
          name="phone"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="98765 43210"
          defaultValue={state.phone?.replace("+91", "")}
          readOnly={state.step === "code"}
          required
        />
      </div>
      {state.step === "code" && (
        <div>
          <label className="label" htmlFor="code">6-digit code sent by SMS</label>
          <input className="input tracking-[0.4em]" id="code" name="code" inputMode="numeric" maxLength={6} autoFocus required />
          {state.devCode && (
            <p className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-800">Dev mode, no SMS provider set. Code: {state.devCode}</p>
          )}
        </div>
      )}
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Please wait…" : state.step === "phone" ? "Send code" : "Verify and continue"}
      </button>
    </form>
  );
}
