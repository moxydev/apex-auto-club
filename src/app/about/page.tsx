import type { Metadata } from "next";
import { CtaBand, PageHero, SectionHeading } from "@/components/sections";
import { CarArt } from "@/components/CarArt";

export const metadata: Metadata = { title: "About us", description: "The story behind APEX AUTO CLUB.", alternates: { canonical: "/about" } };

const VALUES = [
  { t: "Cars first", d: "Every prize is a car we'd want to own ourselves — properly sourced, inspected and described honestly." },
  { t: "Open books", d: "Entry caps, closing dates and draw records are public. If you want to check our work, you can." },
  { t: "Fair play", d: "Clear rules, a free entry route where required, and limits per person to keep things balanced." },
  { t: "Respect", d: "We encourage responsible participation and make it easy to set limits or take a break." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About us" title="Car people, building something different." intro="APEX AUTO CLUB was founded in England by enthusiasts who wanted car competitions to feel premium, transparent and fair." />
      <section className="container-x mt-16 grid items-center gap-12 lg:grid-cols-2">
        <div className="prose-apex">
          <p className="text-lg text-white/85">
            We started APEX AUTO CLUB with a simple idea: if you&apos;re going to give away incredible cars, do it properly.
          </p>
          <p>That means describing every car accurately, publishing exactly how many entries are available, never moving the goalposts, and recording every draw in a way anyone can check.</p>
          <p className="text-sm text-white/45">[Placeholder: replace this section with your real founding story, team and company details before launch.]</p>
        </div>
        <div className="relative border border-white/10 bg-[radial-gradient(ellipse_at_50%_80%,#2a2416,#0b0b0b_70%)] p-8">
          <CarArt style="saloon" accent="#5a5f66" className="w-full" title="Saloon car illustration" />
        </div>
      </section>
      <section className="container-x mt-24">
        <SectionHeading eyebrow="What we stand for" title="Our values" />
        <div className="mt-12 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v) => (
            <div key={v.t} className="bg-charcoal p-8">
              <h3 className="text-2xl font-semibold text-gold">{v.t}</h3>
              <p className="mt-3 text-sm text-white/65">{v.d}</p>
            </div>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
