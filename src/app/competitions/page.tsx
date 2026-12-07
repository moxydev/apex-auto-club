import type { Metadata } from "next";
import { getCompetitions, getFinishedCompetitions } from "@/lib/data";
import { PageHero } from "@/components/sections";
import { CompetitionBrowser } from "@/components/CompetitionBrowser";
import { CompetitionCard } from "@/components/CompetitionCard";

export const metadata: Metadata = {
  title: "Live car competitions",
  description: "Browse every live APEX AUTO CLUB car competition — prize values, entry caps, closing dates and live countdowns.",
  alternates: { canonical: "/competitions" },
};
export const revalidate = 60;

export default async function CompetitionsPage() {
  const [live, finished] = await Promise.all([getCompetitions(), getFinishedCompetitions()]);
  const anyDemo = live.some((c) => c.isDemo);
  return (
    <>
      <PageHero eyebrow="The garage" title="Live competitions" intro="Every car, every cap, every closing date — in one place." />
      <section className="container-x mt-12">
        {anyDemo && (
          <p className="mb-8 border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-sm text-amber-200">
            Competitions marked <strong>Demo data</strong> are examples used to show how the site works. They are not open for real entry.
          </p>
        )}
        {live.length ? <CompetitionBrowser items={live} /> : <p className="text-white/60">No live competitions right now — check back soon.</p>}
      </section>
      {finished.length > 0 && (
        <section className="container-x mt-24">
          <h2 className="text-3xl font-semibold">Recently closed</h2>
          <div className="mt-8 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
            {finished.map((c) => (
              <CompetitionCard key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
