"use client";

import { useMemo, useState } from "react";
import type { Competition } from "@/lib/types";
import { CompetitionCard } from "./CompetitionCard";
import { effectiveStatus } from "@/lib/format";

type Sort = "closing" | "value" | "price" | "popular";

export function CompetitionBrowser({ items }: { items: Competition[] }) {
  const makes = useMemo(() => Array.from(new Set(items.map((c) => c.make))).sort(), [items]);
  const [make, setMake] = useState("all");
  const [sort, setSort] = useState<Sort>("closing");
  const [q, setQ] = useState("");

  const shown = useMemo(() => {
    let list = items.filter((c) => (make === "all" || c.make === make) && `${c.title} ${c.make} ${c.model}`.toLowerCase().includes(q.toLowerCase()));
    list = [...list].sort((a, b) => {
      if (sort === "value") return b.prizeValue - a.prizeValue;
      if (sort === "price") return a.entryPrice - b.entryPrice;
      if (sort === "popular") return b.entriesSold / b.maxEntries - a.entriesSold / a.maxEntries;
      return new Date(a.closesAt).getTime() - new Date(b.closesAt).getTime();
    });
    // live ones first
    return list.sort((a, b) => Number(effectiveStatus(b) === "live") - Number(effectiveStatus(a) === "live"));
  }, [items, make, sort, q]);

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by make">
          {["all", ...makes].map((m) => (
            <button
              key={m}
              onClick={() => setMake(m)}
              aria-pressed={make === m}
              className={`border px-4 py-2 font-display text-xs uppercase tracking-[0.18em] transition ${
                make === m ? "border-gold bg-gold text-ink" : "border-white/15 text-white/70 hover:border-gold hover:text-gold"
              }`}
            >
              {m === "all" ? "All makes" : m}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <div>
            <label htmlFor="search" className="sr-only">Search</label>
            <input id="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cars" className="input w-44 py-2.5" />
          </div>
          <div>
            <label htmlFor="sort" className="sr-only">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="input py-2.5">
              <option value="closing">Closing soonest</option>
              <option value="value">Highest value</option>
              <option value="price">Lowest entry price</option>
              <option value="popular">Most popular</option>
            </select>
          </div>
        </div>
      </div>
      <p className="mt-6 text-sm text-white/50" aria-live="polite">
        {shown.length} competition{shown.length === 1 ? "" : "s"}
      </p>
      <div className="mt-6 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((c) => (
          <CompetitionCard key={c.id} c={c} />
        ))}
      </div>
    </>
  );
}
