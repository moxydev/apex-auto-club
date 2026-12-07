import Link from "next/link";
import type { EntryModel, Testimonial, Winner } from "@/lib/types";
import { dateOnly } from "@/lib/format";
import { CarArt } from "./CarArt";

export function SectionHeading({ eyebrow, title, intro, align = "left" }: { eyebrow: string; title: string; intro?: string; align?: "left" | "center" }) {
  return (
    <div className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-4xl font-semibold leading-[0.95] sm:text-5xl">{title}</h2>
      <div className={`gold-rule mt-5 ${align === "center" ? "mx-auto" : ""}`} />
      {intro && <p className="mt-5 text-white/65">{intro}</p>}
    </div>
  );
}

export function PageHero({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <section className="relative overflow-hidden border-b border-white/10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgba(201,164,92,0.14),transparent_55%)]" />
      <div className="container-x relative py-16 sm:py-24">
        <p className="eyebrow animate-fade-up">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl animate-fade-up text-5xl font-bold leading-[0.9] sm:text-7xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl animate-fade-up text-lg text-white/65">{intro}</p>}
      </div>
    </section>
  );
}

export function howSteps(model: EntryModel) {
  return [
    { n: "01", t: "Choose your car", d: "Browse live competitions. Each shows the prize value, entry cap, closing date and exactly how the winner will be chosen." },
    model === "skill_based"
      ? { n: "02", t: "Answer the question", d: "Answer the competition question. Only correct answers go forward, as set out in the competition terms." }
      : { n: "02", t: "Enter — paid or free", d: "Buy entries online, or use the free postal entry route. Free entries are treated exactly the same as paid ones." },
    { n: "03", t: "Get your entry numbers", d: "Your entry numbers appear instantly in your account and in your confirmation email." },
    { n: "04", t: "Watch the draw", d: "When the competition closes, the result is recorded with a full audit trail and published on our winners page." },
  ];
}

export function HowItWorks({ model }: { model: EntryModel }) {
  return (
    <div className="grid gap-px overflow-hidden border border-white/10 bg-white/10 md:grid-cols-2 lg:grid-cols-4">
      {howSteps(model).map((s) => (
        <div key={s.n} className="group relative bg-charcoal p-8 transition hover:bg-[#1c1c1c]">
          <span className="font-display text-6xl font-bold text-white/[0.06] transition group-hover:text-gold/20">{s.n}</span>
          <h3 className="mt-2 text-2xl font-semibold">{s.t}</h3>
          <p className="mt-3 text-sm leading-relaxed text-white/60">{s.d}</p>
        </div>
      ))}
    </div>
  );
}

export function WinnerCard({ w }: { w: Winner }) {
  return (
    <article className="card group overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden bg-[radial-gradient(ellipse_at_50%_70%,#262626,#0b0b0b_70%)]">
        {w.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.photoUrl} alt={`${w.firstName} with their ${w.prizeTitle}`} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="flex h-full items-end justify-center">
            <CarArt style="coupe" accent="#8a8f96" className="w-[88%] opacity-70" title="Placeholder vehicle illustration" />
          </div>
        )}
        {w.isDemo && (
          <span className="absolute left-3 top-3 border border-amber-400/40 bg-ink/80 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-amber-300">
            Example layout — not a real winner
          </span>
        )}
      </div>
      <div className="p-6">
        <p className="eyebrow">{w.drawDate ? `Drawn ${dateOnly(w.drawDate)}` : "Winner"}</p>
        <h3 className="mt-2 text-2xl font-semibold">
          {w.firstName}
          {w.location ? <span className="text-white/50"> · {w.location}</span> : null}
        </h3>
        <p className="mt-1 text-gold">{w.prizeTitle}</p>
        {w.story && <p className="mt-3 text-sm text-white/60">{w.story}</p>}
        {w.videoUrl && (
          <a href={w.videoUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm text-gold underline underline-offset-4">
            Watch the handover video
          </a>
        )}
      </div>
    </article>
  );
}

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
        <p className="font-display text-2xl uppercase tracking-wider">Reviews from real members</p>
        <p className="max-w-lg text-sm text-white/60">
          We only publish reviews from verified customers who have given permission. As our first competitions complete, their
          feedback will appear here.
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {items.map((t) => (
        <figure key={t.id} className="card p-8">
          {t.rating && (
            <div className="mb-4 text-gold" aria-label={`${t.rating} out of 5 stars`}>
              {"★".repeat(t.rating)}
              <span className="text-white/20">{"★".repeat(5 - t.rating)}</span>
            </div>
          )}
          <blockquote className="text-white/80">&ldquo;{t.quote}&rdquo;</blockquote>
          <figcaption className="mt-5 text-sm">
            <span className="font-semibold">{t.name}</span>
            {t.location && <span className="text-white/50"> · {t.location}</span>}
            <span className="ml-2 text-[10px] uppercase tracking-widest text-emerald-300">Verified</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

const TRUST = [
  { t: "Capped entries", d: "Every competition has a fixed maximum number of entries, shown live on the page." },
  { t: "Fixed closing dates", d: "Closing dates and times are published up front and are only changed in line with our terms." },
  { t: "Free entry route", d: "Where we offer paid entry, a free postal route is available with equal chance of winning." },
  { t: "Audited draws", d: "Every step of winner selection is logged in an append-only record and published with the result." },
  { t: "Secure payments", d: "Card payments are handled by Stripe. We never see or store your full card number." },
  { t: "Real prizes, clearly described", d: "Make, model, year, specification and value are listed for every prize, plus any cash alternative." },
];

export function TrustGrid() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {TRUST.map((x) => (
        <div key={x.t} className="flex gap-4">
          <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center border border-gold/50 text-gold" aria-hidden="true">
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 10l4 4 8-8" />
            </svg>
          </span>
          <div>
            <h3 className="text-xl font-semibold">{x.t}</h3>
            <p className="mt-1 text-sm text-white/60">{x.d}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CtaBand() {
  return (
    <section className="container-x mt-24">
      <div className="relative overflow-hidden border border-gold/30 bg-gradient-to-br from-charcoal via-ink to-charcoal p-10 sm:p-16">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
        <p className="eyebrow">Live now</p>
        <h2 className="mt-3 max-w-2xl text-4xl font-bold sm:text-6xl">Your next car is waiting.</h2>
        <Link href="/competitions" className="btn-gold mt-8">
          Enter competitions
        </Link>
      </div>
    </section>
  );
}
