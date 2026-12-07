"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction, resetRequestAction, updatePasswordAction, type FormState } from "@/app/account/actions";
import { Field, FormMessage } from "./Field";
import { REGIONS } from "@/lib/config";

const init: FormState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, init);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next || "/account"} />
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" required error={state.errors?.email} />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required error={state.errors?.password} />
      <div className="flex justify-end text-sm">
        <Link href="/account/reset" className="text-white/60 hover:text-gold">Forgotten password?</Link>
      </div>
      <button className="btn-gold w-full" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, init);
  if (state.ok) return <FormMessage state={state} />;
  const e = state.errors || {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstName" autoComplete="given-name" required error={e.firstName} />
        <Field label="Last name" name="lastName" autoComplete="family-name" required error={e.lastName} />
      </div>
      <Field label="Email" name="email" type="email" autoComplete="email" required error={e.email} />
      <Field label="Password" name="password" type="password" autoComplete="new-password" required error={e.password} hint="At least 10 characters, including a letter and a number." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Date of birth" name="dateOfBirth" type="date" autoComplete="bday" required error={e.dateOfBirth} />
        <div>
          <label htmlFor="f-region" className="label">Where do you live?</label>
          <select id="f-region" name="region" className="input" defaultValue="" required aria-invalid={!!e.region}>
            <option value="" disabled>Select…</option>
            {REGIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          {e.region && <p className="field-error">{e.region}</p>}
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm text-white/70">
        <input type="checkbox" name="acceptTerms" className="mt-1 accent-[#C9A45C]" />
        <span>I am 18 or over and accept the <Link href="/terms" className="text-gold underline">terms</Link> and <Link href="/privacy" className="text-gold underline">privacy policy</Link>.</span>
      </label>
      {e.acceptTerms && <p className="field-error">{e.acceptTerms}</p>}
      <label className="flex items-start gap-3 text-sm text-white/70">
        <input type="checkbox" name="marketingConsent" className="mt-1 accent-[#C9A45C]" />
        <span>Email me about new competitions, winners and offers (optional — unsubscribe any time).</span>
      </label>
      <button className="btn-gold w-full" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(resetRequestAction, init);
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" autoComplete="email" required error={state.errors?.email} />
      <button className="btn-gold w-full" disabled={pending}>{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, init);
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="New password" name="password" type="password" autoComplete="new-password" required error={state.errors?.password} />
      <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required error={state.errors?.confirm} />
      <button className="btn-gold w-full" disabled={pending}>{pending ? "Saving…" : "Update password"}</button>
    </form>
  );
}
