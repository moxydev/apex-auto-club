import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompetitionBySlug, getSettings } from "@/lib/data";
import { dateTime, effectiveStatus, inFinalWeek, money, moneyWhole, num } from "@/lib/format";
import { siteUrl } from "@/lib/config";
import { Gallery } from "@/components/Gallery";
import { EntryPanel } from "@/components/EntryPanel";
import { Countdown } from "@/components/Countdown";
import { DemoBadge, ProgressBar, StatusPill } from "@/components/CompetitionCard";

export const revalidate = 30;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCompetitionBySlug(slug);
  if (!c) return { title: "Competition not found" };
  const desc = `Win a ${c.year} ${c.make} ${c.model} worth ${moneyWhole(c.prizeValue)}. ${num(c.maxEntries)} maximum entries. Closes when all entries are sold, or ${dateTime(c.closesAt)} at the latest.`;
  return {
    title: `Win a ${c.year} ${c.title}`,
    description: desc,
    alternates: { canonical: `/competitions/${c.slug}` },
    openGraph: { title: `Win a ${c.year} ${c.title}`, description: desc, images: c.images[0] ? [c.images[0].url] : undefined },
    robots: c.isDemo ? { index: false } : undefined,
  };
}

export default async function CompetitionPage({ params }: Params) {
  const { slug } = await params;
  const [c, settings] = await Promise.all([getCompetitionBySlug(slug), getSettings()]);
  if (!c) notFound();
  const status = effectiveStatus(c);
  const open = status === "live";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${c.year} ${c.make} ${c.model}`,
    brand: { "@type": "Brand", name: c.make },
    description: c.description,
    image: c.images.map((i) => i.url),
    offers: {
      "@type": "Offer",
      priceCurrency: "GBP",
      price: (c.entryPrice / 100).toFixed(2),
      availability: open ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      url: `${siteUrl}/competitions/${c.slug}`,
      validThrough: c.closesAt,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="container-x pt-6">
        <nav aria-label="Breadcrumb" className="text-xs uppercase tracking-widest text-white/40">
          <Link href="/competitions" className="hover:text-gold">Competitions</Link> <span className="mx-2">/</span>
          <span className="text-white/70">{c.title}</span>
        </nav>
      </div>
      <section className="container-x mt-6 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Gallery c={c} />
          <div className="mt-10">
            <h2 className="text-3xl font-semibold">Specification</h2>
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-3">
              <div className="bg-charcoal p-5">
                <dt className="text-[10px] uppercase tracking-widest text-white/45">Year</dt>
                <dd className="mt-1 font-display text-xl">{c.year}</dd>
              </div>
              {c.specs.map((s) => (
                <div key={s.label} className="bg-charcoal p-5">
                  <dt className="text-[10px] uppercase tracking-widest text-white/45">{s.label}</dt>
                  <dd className="mt-1 font-display text-xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="mt-10">
            <h2 className="text-3xl font-semibold">About this car</h2>
            <p className="mt-4 max-w-2xl whitespace-pre-line leading-relaxed text-white/70">{c.description}</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <div className="card p-6">
              <h3 className="text-xl font-semibold">Winner selection</h3>
              <p className="mt-2 text-sm text-white/65">{c.drawMethodSummary}</p>
              <Link href="/winners#draws" className="mt-3 inline-block text-sm text-gold underline underline-offset-4">See published draw records</Link>
            </div>
            <div className="card p-6">
              <h3 className="text-xl font-semibold">Eligibility</h3>
              <p className="mt-2 text-sm text-white/65">
                Open to residents of {settings.allowedRegions.map((r) => r.replace("_", " ")).join(", ")} aged {settings.minAge}+. Full rules in the{" "}
                <Link href="/terms" className="text-gold underline underline-offset-4">competition terms</Link>.
              </p>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="flex flex-wrap gap-2">
              <StatusPill c={c} />
              {c.isDemo && <DemoBadge />}
            </div>
            <p className="eyebrow mt-5">{c.year} · {c.make}</p>
            <h1 className="mt-2 text-5xl font-bold leading-[0.9] sm:text-6xl">{c.model}</h1>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="border border-gold/40 bg-gold/5 p-4">
                <div className="text-[10px] uppercase tracking-widest text-white/50">Prize value</div>
                <div className="font-display text-3xl font-semibold text-gold">{moneyWhole(c.prizeValue)}</div>
              </div>
              <div className="border border-white/10 p-4">
                <div className="text-[10px] uppercase tracking-widest text-white/50">{c.cashAlternative ? "Cash alternative" : "Entry price"}</div>
                <div className="font-display text-3xl font-semibold">{c.cashAlternative ? moneyWhole(c.cashAlternative) : money(c.entryPrice)}</div>
              </div>
            </div>
            <div className="mt-6">
              <ProgressBar c={c} />
              <p className="mt-2 text-xs text-white/45">
                Maximum {num(c.maxEntries)} entries · {num(Math.max(0, c.maxEntries - c.entriesSold))} remaining
              </p>
            </div>
            <div className="mt-6">
              <div className="border border-gold/30 bg-gold/5 px-4 py-3">
                <p className="font-display text-lg uppercase tracking-wider text-white">Closes when all {num(c.maxEntries)} entries are sold</p>
                <p className="text-sm text-white/60">or on {dateTime(c.closesAt)} (UK time) at the latest — whichever comes first.</p>
              </div>
              {open && inFinalWeek(c.closesAt) && <div className="mt-3"><Countdown to={c.closesAt} size="lg" /></div>}
            </div>
            <div className="mt-8">
              <EntryPanel
                c={c}
                open={open}
                entryModel={settings.entryModel}
                wrongAnswerPolicy={settings.wrongAnswerPolicy}
              />
            </div>
          </div>
        </aside>
      </section>
    </>
  );
}
