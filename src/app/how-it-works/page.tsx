import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { CtaBand, HowItWorks, PageHero, SectionHeading, TrustGrid } from "@/components/sections";

export const metadata: Metadata = {
  title: "How it works",
  description: "How APEX AUTO CLUB car competitions work — entering, free entry, entry numbers and how winners are selected.",
  alternates: { canonical: "/how-it-works" },
};

export default async function HowItWorksPage() {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="How it works" title="Simple to enter. Built to be fair." intro="Here's exactly what happens from the moment you pick a car to the moment a winner gets the keys." />
      <section className="container-x mt-16">
        <HowItWorks model={s.entryModel} />
      </section>

      <section className="container-x mt-24 grid gap-12 lg:grid-cols-2">
        <div>
          <SectionHeading eyebrow="Entering" title="Paid and free entry" />
          <div className="prose-apex mt-8">
            {s.entryModel === "paid_with_free_route" && (
              <>
                <p>You can buy entries online at the price shown on each competition. Alternatively, you can enter <strong>free of charge by post</strong>. Postal entries are added to the same draw, with the same chance of winning, and are subject to the same entry limits per person.</p>
                <p><Link href="/free-entry">Read the free entry instructions</Link>.</p>
              </>
            )}
            {s.entryModel === "skill_based" && (
              <p>Each competition includes a question. Only entrants who answer correctly are entered into the selection, as set out in the competition terms. The question is designed to require genuine knowledge or skill.</p>
            )}
            {s.entryModel === "free_only" && <p>All current competitions are free to enter. No payment is ever required.</p>}
            <p>Each competition has a <strong>maximum number of entries</strong> and a <strong>maximum per person</strong>. When the cap is reached the competition closes early; otherwise it closes at the published date and time.</p>
            <p>You must be {s.minAge} or over and live in an eligible area ({s.allowedRegions.map((r) => r.replace("_", " ")).join(", ")}) to enter.</p>
          </div>
        </div>
        <div>
          <SectionHeading eyebrow="The draw" title="How winners are chosen" />
          <div className="prose-apex mt-8">
            <ol>
              <li><strong>Closure is confirmed</strong> — entries stop at the closing time or when the cap is reached.</li>
              <li><strong>Eligibility is checked</strong> — refunded, duplicate or ineligible entries are excluded and the totals are recorded.</li>
              <li><strong>The method is recorded</strong> — the selection method published for that competition is logged, along with any independent observer.</li>
              <li><strong>The winner is selected</strong> — the winning entry number, date and time are recorded, with evidence such as a recording.</li>
              <li><strong>The result is published</strong> — the full record and audit trail appear on our <Link href="/winners#draws">winners page</Link>.</li>
            </ol>
            <p>Every step is written to an append-only audit log that cannot be edited afterwards — not even by our own staff.</p>
          </div>
        </div>
      </section>

      <section className="container-x mt-24">
        <SectionHeading eyebrow="Our commitments" title="Why you can trust us" />
        <div className="mt-12"><TrustGrid /></div>
      </section>
      <CtaBand />
    </>
  );
}
