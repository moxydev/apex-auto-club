import Link from "next/link";
import type { Competition } from "@/lib/types";
import { effectiveStatus, money, moneyWhole, num, percentSold, statusLabel, dateOnly, inFinalWeek } from "@/lib/format";
import { CarArt } from "./CarArt";
import { Countdown } from "./Countdown";

export function StatusPill({ c }: { c: Competition }) {
  const s = effectiveStatus(c);
  const tone =
    s === "live" ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" : s === "sold_out" || s === "closed" ? "bg-white/10 text-white/70 border-white/20" : "bg-gold/15 text-gold border-gold/30";
  return (
    <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest ${tone}`}>
      {s === "live" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />}
      {statusLabel[s]}
    </span>
  );
}

export function DemoBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-300 ${className}`}>
      Demo data
    </span>
  );
}

export function ProgressBar({ c }: { c: Competition }) {
  const pct = percentSold(c);
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs text-white/60">
        <span>
          <span className="font-semibold text-white">{num(c.entriesSold)}</span> / {num(c.maxEntries)} entries
        </span>
        <span className="text-gold">{pct}% sold</span>
      </div>
      <div className="h-1.5 w-full bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Entries sold">
        <div className="h-full bg-gradient-to-r from-gold-dark via-gold to-gold-light" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CompetitionVisual({ c, className = "" }: { c: Competition; className?: string }) {
  if (c.images[0]) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={c.images[0].url} alt={c.images[0].alt || c.title} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div className={`relative flex h-full w-full items-end justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_80%,#2a2a2a_0%,#0c0c0c_70%)] ${className}`}>
      <div className="absolute inset-x-0 bottom-[18%] h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
      <CarArt style={c.bodyStyle} accent={c.accent} className="relative w-[92%] translate-y-[4%]" title={`${c.title} illustration`} />
    </div>
  );
}

export function CompetitionCard({ c }: { c: Competition }) {
  const s = effectiveStatus(c);
  const open = s === "live";
  return (
    <article data-make={c.make} data-search={`${c.title} ${c.make} ${c.model}`.toLowerCase()} className="group card flex flex-col overflow-hidden transition duration-500 hover:-translate-y-1 hover:border-gold/40 hover:shadow-[0_20px_60px_-20px_rgba(201,164,92,0.25)]">
      <Link href={`/competitions/${c.slug}`} className="relative block aspect-[16/10] overflow-hidden" aria-label={`${c.title} — view competition`}>
        <CompetitionVisual c={c} className="transition duration-700 group-hover:scale-105" />
        <div className="absolute left-4 top-4 flex gap-2">
          <StatusPill c={c} />
          {c.isDemo && <DemoBadge />}
        </div>
        <div className="absolute right-4 top-4 border border-gold/40 bg-ink/80 px-3 py-1.5 text-right backdrop-blur">
          <div className="text-[9px] uppercase tracking-widest text-white/50">Prize value</div>
          <div className="font-display text-lg font-semibold text-gold">{moneyWhole(c.prizeValue)}</div>
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <p className="eyebrow">
          {c.year} · {c.make}
        </p>
        <h3 className="mt-1 text-2xl font-semibold leading-tight">
          <Link href={`/competitions/${c.slug}`} className="hover:text-gold">
            {c.model}
          </Link>
        </h3>
        <dl className="mt-4 grid grid-cols-3 gap-2 border-y border-white/10 py-3 text-center">
          {c.specs.slice(0, 3).map((sp) => (
            <div key={sp.label}>
              <dt className="text-[9px] uppercase tracking-widest text-white/40">{sp.label}</dt>
              <dd className="mt-0.5 truncate text-xs text-white/85" title={sp.value}>
                {sp.value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-4">
          <ProgressBar c={c} />
        </div>
        <div className="mt-4">
          {open && inFinalWeek(c.closesAt) ? (
            <>
              <p className="mb-1.5 text-[10px] uppercase tracking-widest text-gold">Final week — closes when sold out or at</p>
              <Countdown to={c.closesAt} />
            </>
          ) : open ? (
            <div className="border border-white/10 bg-ink/60 px-3 py-2.5">
              <p className="font-display text-sm uppercase tracking-wider text-white">Closes when sold out</p>
              <p className="mt-0.5 text-[11px] text-white/45">or {dateOnly(c.closesAt)} at the latest</p>
            </div>
          ) : (
            <p className="text-sm text-white/60">{statusLabel[s]}</p>
          )}
        </div>
        <div className="mt-6 flex items-center justify-between gap-4 pt-2">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-white/45">Per entry</div>
            <div className="font-display text-2xl font-semibold">{c.entryPrice > 0 ? money(c.entryPrice) : "Free"}</div>
          </div>
          <Link href={`/competitions/${c.slug}`} className={open ? "btn-gold px-5 py-3" : "btn-outline px-5 py-3"}>
            {open ? "Enter now" : "View"}
          </Link>
        </div>
      </div>
    </article>
  );
}
