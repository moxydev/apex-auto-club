"use client";

import Link from "next/link";
import { useBasket } from "./BasketProvider";
import { money } from "@/lib/format";

export function BasketView() {
  const { items, ready, subtotal, update, remove } = useBasket();
  if (!ready) return <div data-basket-view className="h-40" />;
  if (items.length === 0)
    return (
      <div className="card p-10 text-center">
        <p className="font-display text-2xl uppercase tracking-wider">Your basket is empty</p>
        <p className="mt-2 text-white/60">Pick a car and choose your entries.</p>
        <Link href="/competitions" className="btn-gold mt-6">Browse competitions</Link>
      </div>
    );
  return (
    <div className="grid gap-10 lg:grid-cols-3">
      <ul className="space-y-4 lg:col-span-2">
        {items.map((i) => (
          <li key={i.competitionId} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href={`/competitions/${i.slug}`} className="font-display text-2xl uppercase hover:text-gold">{i.title}</Link>
              <p className="text-sm text-white/50">{money(i.unitPrice)} per entry{i.answerIndex != null ? " · question answered" : ""}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center">
                <button aria-label="Fewer" onClick={() => update(i.competitionId, i.quantity - 1)} className="h-10 w-10 border border-white/15 hover:border-gold">−</button>
                <span className="w-14 text-center font-display text-xl tabular-nums" aria-live="polite">{i.quantity}</span>
                <button aria-label="More" onClick={() => update(i.competitionId, i.quantity + 1)} className="h-10 w-10 border border-white/15 hover:border-gold">+</button>
              </div>
              <span className="w-24 text-right font-display text-xl text-gold">{money(i.quantity * i.unitPrice)}</span>
              <button onClick={() => remove(i.competitionId)} className="text-xs uppercase tracking-wider text-white/50 hover:text-red-300">Remove</button>
            </div>
          </li>
        ))}
      </ul>
      <aside className="card h-fit p-6">
        <h2 className="text-2xl font-semibold">Summary</h2>
        <dl className="mt-5 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-white/60">Entries</dt><dd>{items.reduce((n, i) => n + i.quantity, 0)}</dd></div>
          <div className="flex justify-between border-t border-white/10 pt-3 text-lg"><dt>Subtotal</dt><dd className="font-display text-2xl text-gold">{money(subtotal)}</dd></div>
        </dl>
        <p className="mt-2 text-xs text-white/40">Discount codes can be applied at checkout. Final prices are confirmed on the server.</p>
        <Link href="/checkout" className="btn-gold mt-6 w-full">Proceed to checkout</Link>
        <Link href="/free-entry" className="mt-4 block text-center text-xs text-white/50 underline underline-offset-4 hover:text-gold">Prefer to enter free by post?</Link>
      </aside>
    </div>
  );
}
