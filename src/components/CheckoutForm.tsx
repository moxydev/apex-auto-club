"use client";

import Link from "next/link";
import { useState } from "react";
import { useBasket } from "./BasketProvider";
import { money } from "@/lib/format";

interface Prefill {
  name: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postcode: string;
  phone: string;
}

export function CheckoutForm({ profile, minAge, freeRoute }: { profile: Prefill; minAge: number; freeRoute: boolean }) {
  const { items, ready, subtotal } = useBasket();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!ready) return <div className="h-40" />;
  if (items.length === 0)
    return (
      <div className="card max-w-xl p-8">
        <p>Your basket is empty.</p>
        <Link href="/competitions" className="btn-gold mt-5">Browse competitions</Link>
      </div>
    );

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    setErrors({});
    setFormError(null);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({ competitionId: i.competitionId, quantity: i.quantity, answerIndex: i.answerIndex })),
        billing: {
          fullName: fd.get("fullName"),
          addressLine1: fd.get("addressLine1"),
          addressLine2: fd.get("addressLine2"),
          city: fd.get("city"),
          postcode: fd.get("postcode"),
          phone: fd.get("phone"),
        },
        discountCode: fd.get("discountCode"),
        acceptTerms: fd.get("acceptTerms") === "on",
        confirmAge: fd.get("confirmAge") === "on",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) {
      window.location.href = data.url;
      return;
    }
    const f: Record<string, string> = {};
    for (const [k, v] of Object.entries((data.fields as Record<string, string>) || {})) f[k.replace(/^billing\./, "")] = v;
    setErrors(f);
    setFormError(data.error || "Something went wrong. Please try again.");
    setLoading(false);
  }

  const inp = (name: string, label: string, def: string, opts: { auto?: string; required?: boolean; span?: boolean } = {}) => (
    <div className={opts.span ? "sm:col-span-2" : ""}>
      <label htmlFor={`co-${name}`} className="label">{label}{opts.required === false ? " (optional)" : ""}</label>
      <input id={`co-${name}`} name={name} defaultValue={def} autoComplete={opts.auto} className="input" aria-invalid={!!errors[name]} />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-10 lg:grid-cols-3">
      <div className="space-y-8 lg:col-span-2">
        <fieldset className="card p-6 sm:p-8">
          <legend className="sr-only">Customer information</legend>
          <h2 className="text-2xl font-semibold">Your details</h2>
          <p className="mt-1 text-sm text-white/50">Confirmation and entry numbers will be sent to <strong className="text-white">{profile.email}</strong>.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {inp("fullName", "Full name", profile.name, { auto: "name", span: true })}
            {inp("phone", "Phone", profile.phone, { auto: "tel", required: false, span: true })}
          </div>
        </fieldset>
        <fieldset className="card p-6 sm:p-8">
          <legend className="sr-only">Billing information</legend>
          <h2 className="text-2xl font-semibold">Billing address</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {inp("addressLine1", "Address line 1", profile.addressLine1, { auto: "address-line1", span: true })}
            {inp("addressLine2", "Address line 2", profile.addressLine2, { auto: "address-line2", required: false, span: true })}
            {inp("city", "Town / city", profile.city, { auto: "address-level2" })}
            {inp("postcode", "Postcode", profile.postcode, { auto: "postal-code" })}
          </div>
        </fieldset>
        <fieldset className="card space-y-4 p-6 sm:p-8">
          <legend className="sr-only">Confirmations</legend>
          <label className="flex items-start gap-3 text-sm text-white/75">
            <input type="checkbox" name="confirmAge" className="mt-1 accent-[#C9A45C]" />
            <span>I confirm I am {minAge} or over and meet the eligibility rules.</span>
          </label>
          {errors.confirmAge && <p className="field-error">{errors.confirmAge}</p>}
          <label className="flex items-start gap-3 text-sm text-white/75">
            <input type="checkbox" name="acceptTerms" className="mt-1 accent-[#C9A45C]" />
            <span>
              I have read and accept the <Link href="/terms" target="_blank" className="text-gold underline">competition terms</Link>, <Link href="/refunds" target="_blank" className="text-gold underline">refund policy</Link> and{" "}
              <Link href="/privacy" target="_blank" className="text-gold underline">privacy policy</Link>.
            </span>
          </label>
          {errors.acceptTerms && <p className="field-error">{errors.acceptTerms}</p>}
          {freeRoute && <p className="text-xs text-white/45">No purchase necessary — a <Link href="/free-entry" className="underline">free postal entry route</Link> is available for every competition.</p>}
        </fieldset>
      </div>

      <aside className="h-fit space-y-4 lg:sticky lg:top-24">
        <div className="card p-6">
          <h2 className="text-2xl font-semibold">Order summary</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {items.map((i) => (
              <li key={i.competitionId} className="flex justify-between gap-4">
                <span>{i.title} <span className="text-white/50">× {i.quantity}</span></span>
                <span>{money(i.quantity * i.unitPrice)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-white/10 pt-4">
            <label htmlFor="co-discountCode" className="label">Discount code</label>
            <input id="co-discountCode" name="discountCode" className="input uppercase" autoComplete="off" />
            {errors.discountCode && <p className="field-error">{errors.discountCode}</p>}
          </div>
          <div className="mt-5 flex items-end justify-between border-t border-white/10 pt-4">
            <span className="text-sm uppercase tracking-wider text-white/60">Total</span>
            <span className="font-display text-3xl text-gold">{money(subtotal)}</span>
          </div>
          <p className="mt-1 text-xs text-white/40">Any discount is applied on the payment page.</p>
          {formError && <p className="mt-4 border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">{formError}</p>}
          <button className="btn-gold mt-5 w-full py-4" disabled={loading}>{loading ? "Redirecting to secure payment…" : "Pay securely"}</button>
          <p className="mt-3 flex items-center justify-center gap-2 text-xs text-white/45">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            Card payments processed by Stripe. We never store card details.
          </p>
        </div>
      </aside>
    </form>
  );
}
