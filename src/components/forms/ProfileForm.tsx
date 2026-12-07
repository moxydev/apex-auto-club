"use client";

import { startTransition, useActionState } from "react";
import { updateProfileAction, type FormState } from "@/app/account/actions";
import { Field, FormMessage } from "./Field";
import { REGIONS } from "@/lib/config";
import type { Profile } from "@/lib/types";

export function ProfileForm({ p }: { p: Profile }) {
  const [state, action, pending] = useActionState(updateProfileAction, {} as FormState);
  const e = state.errors || {};
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); const fd = new FormData(ev.currentTarget); startTransition(() => action(fd)); }} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" name="firstName" defaultValue={p.first_name} error={e.firstName} autoComplete="given-name" />
        <Field label="Last name" name="lastName" defaultValue={p.last_name} error={e.lastName} autoComplete="family-name" />
        <Field label="Phone" name="phone" type="tel" defaultValue={p.phone} error={e.phone} autoComplete="tel" />
        <div>
          <label htmlFor="f-region" className="label">Region</label>
          <select id="f-region" name="region" className="input" defaultValue={p.region ?? "england"}>
            {REGIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <Field label="Address line 1" name="addressLine1" defaultValue={p.address_line1} error={e.addressLine1} autoComplete="address-line1" />
        <Field label="Address line 2" name="addressLine2" defaultValue={p.address_line2} error={e.addressLine2} autoComplete="address-line2" />
        <Field label="Town / city" name="city" defaultValue={p.city} error={e.city} autoComplete="address-level2" />
        <Field label="Postcode" name="postcode" defaultValue={p.postcode} error={e.postcode} autoComplete="postal-code" />
      </div>
      <p className="text-xs text-white/40">Email: {p.email} · Date of birth: {p.date_of_birth ?? "—"} (contact us to change these)</p>
      <label className="flex items-start gap-3 text-sm text-white/70">
        <input type="checkbox" name="marketingConsent" defaultChecked={p.marketing_consent} className="mt-1 accent-[#C9A45C]" />
        <span>Send me emails about new competitions, offers and reminders about items left in my basket.</span>
      </label>
      <button className="btn-gold" disabled={pending}>{pending ? "Saving…" : "Save details"}</button>
    </form>
  );
}
