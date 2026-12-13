"use client";
import { useActionState } from "react";
import { otpAction, type OtpState } from "@/app/actions/auth";
import { dicts, type Locale } from "@/lib/i18n";

export function LoginForm({ next, locale }: { next: string; locale: Locale }) {
  const t = dicts[locale];
  const [state, action, pending] = useActionState<OtpState, FormData>(otpAction, { step: "phone" });
  return (
    <form action={action} className="card space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="phone">{t.login.mobile}</label>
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
          <label className="label" htmlFor="code">{t.login.code}</label>
          <input className="input tracking-[0.4em]" id="code" name="code" inputMode="numeric" maxLength={6} autoFocus required />
          {state.devCode && (
            <p className="mt-2 rounded bg-amber-50 p-2 text-xs text-amber-800">{t.login.devCode} {state.devCode}</p>
          )}
        </div>
      )}
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>
        {pending ? t.common.loading : state.step === "phone" ? t.login.send : t.login.verify}
      </button>
    </form>
  );
}
