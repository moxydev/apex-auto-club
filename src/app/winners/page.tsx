import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedDraws, getWinners } from "@/lib/data";
import { PageHero, WinnerCard } from "@/components/sections";
import { dateTime, num } from "@/lib/format";

export const metadata: Metadata = {
  title: "Winners & draw results",
  description: "Every APEX AUTO CLUB winner, with published draw records and a full audit trail of how each winner was selected.",
  alternates: { canonical: "/winners" },
};
export const revalidate = 120;

export default async function WinnersPage() {
  const [winners, draws] = await Promise.all([getWinners(48), getPublishedDraws()]);
  const real = winners.filter((w) => !w.isDemo);
  const demo = winners.filter((w) => w.isDemo);

  return (
    <>
      <PageHero eyebrow="Hall of fame" title="Winners" intro="Real people, real keys. Every result below links to a published draw record so you can see exactly how the winner was chosen." />

      <section className="container-x mt-14">
        {real.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {real.map((w) => <WinnerCard key={w.id} w={w} />)}
          </div>
        ) : (
          <div className="card px-6 py-14 text-center">
            <p className="font-display text-3xl uppercase tracking-wider">Our first winners are coming</p>
            <p className="mx-auto mt-3 max-w-xl text-white/60">
              Winners will be announced here — with their consent — as soon as each competition closes and the draw is completed.
            </p>
            <Link href="/competitions" className="btn-gold mt-8">View live competitions</Link>
          </div>
        )}
      </section>

      {demo.length > 0 && (
        <section className="container-x mt-16">
          <h2 className="text-2xl font-semibold text-white/70">Layout examples</h2>
          <p className="mt-2 text-sm text-amber-200/80">The cards below are demonstration placeholders showing how winner announcements will appear. They are not real winners.</p>
          <div className="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {demo.map((w) => <WinnerCard key={w.id} w={w} />)}
          </div>
        </section>
      )}

      <section id="draws" className="container-x mt-24 scroll-mt-28">
        <p className="eyebrow">Transparency</p>
        <h2 className="mt-3 text-4xl font-semibold sm:text-5xl">Published draw records</h2>
        <p className="mt-4 max-w-2xl text-white/60">
          For each completed competition we publish the entry totals, the selection method, who observed it, the winning entry number and a time-stamped log of every step.
        </p>
        <div className="mt-10 space-y-6">
          {draws.length === 0 && <p className="card p-6 text-white/60">No draws have been completed yet.</p>}
          {draws.map((d) => (
            <article key={d.competitionSlug} className="card p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 md:flex-row">
                <div>
                  <h3 className="text-2xl font-semibold">{d.competitionTitle}</h3>
                  <p className="mt-1 text-sm text-white/50">Drawn {d.drawnAt ? dateTime(d.drawnAt) : "—"}</p>
                </div>
                <div className="border border-gold/40 px-5 py-3 text-center">
                  <div className="text-[10px] uppercase tracking-widest text-white/50">Winning entry</div>
                  <div className="font-display text-3xl font-semibold text-gold">#{d.winningEntryNumber}</div>
                </div>
              </div>
              <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div><dt className="text-white/45">Total entries</dt><dd>{d.totalEntries != null ? num(d.totalEntries) : "—"}</dd></div>
                <div><dt className="text-white/45">Eligible entries</dt><dd>{d.eligibleEntries != null ? num(d.eligibleEntries) : "—"}</dd></div>
                <div><dt className="text-white/45">Method</dt><dd>{d.method}</dd></div>
                <div><dt className="text-white/45">Observer</dt><dd>{d.observer || "—"}</dd></div>
              </dl>
              {d.methodDetails && <p className="mt-4 text-sm text-white/60">{d.methodDetails}</p>}
              <div className="mt-4 flex flex-wrap gap-4 text-sm">
                {d.liveStreamUrl && <a href={d.liveStreamUrl} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-4">Watch the draw</a>}
                {d.evidenceUrl && <a href={d.evidenceUrl} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-4">View evidence</a>}
              </div>
              {d.log.length > 0 && (
                <details className="mt-5 border-t border-white/10 pt-4">
                  <summary className="cursor-pointer text-xs uppercase tracking-widest text-white/60">Audit trail ({d.log.length} steps)</summary>
                  <ol className="mt-3 space-y-1 text-xs text-white/55">
                    {d.log.map((l, i) => (
                      <li key={i}><span className="text-white/35">{dateTime(l.created_at)}</span> — {l.action.replace(/_/g, " ")}</li>
                    ))}
                  </ol>
                </details>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
