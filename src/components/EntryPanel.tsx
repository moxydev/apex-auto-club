"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Competition, EntryModel } from "@/lib/types";
import { money } from "@/lib/format";
import { useBasket } from "./BasketProvider";

interface Props {
  c: Pick<Competition, "id" | "slug" | "title" | "entryPrice" | "maxEntries" | "entriesSold" | "maxPerPerson" | "question" | "answerOptions" | "isDemo">;
  open: boolean;
  entryModel: EntryModel;
  wrongAnswerPolicy: "entry_ineligible" | "block_purchase";
}

const PRESETS = [1, 5, 10, 25, 50];

export function EntryPanel({ c, open, entryModel, wrongAnswerPolicy }: Props) {
  const router = useRouter();
  const { add, items } = useBasket();
  const existing = items.find((i) => i.competitionId === c.id);
  const remaining = Math.max(0, c.maxEntries - c.entriesSold);
  const max = Math.max(1, Math.min(c.maxPerPerson, remaining));
  const [qty, setQty] = useState(existing?.quantity ?? Math.min(10, max));
  const [answer, setAnswer] = useState<number | null>(existing?.answerIndex ?? null);
  const [error, setError] = useState<string | null>(null);

  const needsAnswer = entryModel === "skill_based" && !!c.question && !!c.answerOptions?.length;
  const freeOnly = entryModel === "free_only" || c.entryPrice === 0;

  function addToBasket() {
    setError(null);
    if (needsAnswer && answer === null) return setError("Please answer the competition question.");
    if (qty < 1 || qty > max) return setError(`Choose between 1 and ${max} entries.`);
    add({ competitionId: c.id, slug: c.slug, title: c.title, quantity: qty, unitPrice: c.entryPrice, answerIndex: needsAnswer ? answer : null });
    router.push("/basket");
  }

  if (!open) {
    return (
      <div className="card p-6">
        <p className="font-display text-xl uppercase tracking-wider">Entries are closed</p>
        <p className="mt-2 text-sm text-white/60">This competition is not accepting entries. See the winners page for draw results.</p>
      </div>
    );
  }

  if (freeOnly) {
    return (
      <div className="card p-6">
        <p className="font-display text-xl uppercase tracking-wider">Free to enter</p>
        <p className="mt-2 text-sm text-white/60">This competition is free. Follow the free entry instructions below.</p>
        <Link href="/free-entry" className="btn-gold mt-5 w-full">How to enter free</Link>
      </div>
    );
  }

  return (
    <div className="card p-6" data-entry-panel={JSON.stringify({ id: c.id, slug: c.slug, title: c.title, price: c.entryPrice, max })}>
      {c.isDemo && (
        <p className="mb-5 border border-amber-400/30 bg-amber-400/5 px-3 py-2 text-xs text-amber-200">
          Demonstration competition. Checkout works only in Stripe test mode — no real entries can be bought.
        </p>
      )}
      <div className="flex items-baseline justify-between">
        <span className="text-xs uppercase tracking-widest text-white/50">Choose your entries</span>
        <span className="text-xs text-white/40">Max {max} per person</span>
      </div>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {PRESETS.filter((p) => p <= max).map((p) => (
          <button
            key={p}
            onClick={() => setQty(p)}
            aria-pressed={qty === p}
            className={`border py-2.5 font-display text-lg font-semibold transition ${qty === p ? "border-gold bg-gold text-ink" : "border-white/15 hover:border-gold"}`}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3">
        <button aria-label="Fewer entries" onClick={() => setQty(Math.max(1, qty - 1))} className="h-12 w-12 border border-white/15 text-xl hover:border-gold">−</button>
        <label htmlFor="qty" className="sr-only">Number of entries</label>
        <input
          id="qty"
          type="number"
          min={1}
          max={max}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Math.min(max, Number(e.target.value) || 1)))}
          className="input h-12 flex-1 text-center font-display text-2xl"
        />
        <button aria-label="More entries" onClick={() => setQty(Math.min(max, qty + 1))} className="h-12 w-12 border border-white/15 text-xl hover:border-gold">+</button>
      </div>
      <input type="range" min={1} max={max} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="mt-4 w-full accent-[#C9A45C]" aria-label="Entries slider" />

      {needsAnswer && (
        <fieldset className="mt-6 border-t border-white/10 pt-5">
          <legend className="text-xs uppercase tracking-widest text-gold">Competition question</legend>
          <p className="mt-2 font-medium">{c.question}</p>
          <div className="mt-3 space-y-2">
            {c.answerOptions!.map((opt, idx) => (
              <label key={idx} className={`flex cursor-pointer items-center gap-3 border px-4 py-3 text-sm transition ${answer === idx ? "border-gold bg-gold/10" : "border-white/10 hover:border-white/30"}`}>
                <input type="radio" name="answer" checked={answer === idx} onChange={() => setAnswer(idx)} className="accent-[#C9A45C]" />
                {opt}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-white/45">
            {wrongAnswerPolicy === "entry_ineligible"
              ? "Incorrect answers are not entered into the draw and are not refunded, as set out in the terms."
              : "You must answer correctly to complete your purchase."}
          </p>
        </fieldset>
      )}

      <div className="mt-6 flex items-end justify-between border-t border-white/10 pt-5">
        <div>
          <div className="text-xs uppercase tracking-widest text-white/50">Total</div>
          <div className="font-display text-4xl font-semibold text-gold">{money(qty * c.entryPrice)}</div>
        </div>
        <div className="text-right text-xs text-white/50">
          {qty} × {money(c.entryPrice)}
        </div>
      </div>
      {error && <p className="field-error mt-3" role="alert">{error}</p>}
      <button onClick={addToBasket} className="btn-gold mt-5 w-full py-4 text-base">
        {existing ? "Update basket" : "Add to basket"}
      </button>

      {entryModel === "paid_with_free_route" && (
        <div className="mt-5 border border-gold/30 bg-gold/5 p-4 text-sm">
          <p className="font-display text-base uppercase tracking-wider text-gold">Free entry route available</p>
          <p className="mt-1 text-white/70">
            You can enter this competition once for free by post (1 free entry per person). Each entry has the same chance of winning as a paid entry.{" "}
            <Link href="/free-entry" className="text-gold underline underline-offset-4">How to enter free</Link>
          </p>
        </div>
      )}
    </div>
  );
}
