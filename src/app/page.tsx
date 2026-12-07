import Link from "next/link";
import { getCompetitions, getSettings, getTestimonials, getWinners } from "@/lib/data";
import { CompetitionCard } from "@/components/CompetitionCard";
import { CarArt } from "@/components/CarArt";
import { HowItWorks, SectionHeading, Testimonials, TrustGrid, WinnerCard } from "@/components/sections";
import { NewsletterForm } from "@/components/forms/NewsletterForm";

export const revalidate = 60;

export default async function HomePage() {
  const [featuredOnly, allLive, settings, winners, testimonials] = await Promise.all([
    getCompetitions({ featured: true }),
    getCompetitions(),
    getSettings(),
    getWinners(3),
    getTestimonials(),
  ]);
  const featured = featuredOnly.length ? featuredOnly : allLive;
  const freeRoute = settings.entryModel === "paid_with_free_route";

  return (
    <>
      {/* HERO */}
      <section className="relative -mt-20 flex min-h-[100svh] items-center overflow-hidden pt-20">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_60%,#2b2416_0%,#0d0d0d_45%,#080808_75%)]" />
          <div className="absolute inset-x-0 top-[62%] h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" />
          <div className="absolute inset-x-0 top-[62%] h-40 bg-gradient-to-b from-gold/[0.06] to-transparent" />
          <div className="absolute -left-1/4 top-1/3 h-[2px] w-1/2 rotate-[-8deg] bg-gradient-to-r from-transparent via-gold/40 to-transparent blur-[1px]" />
          <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-ink to-transparent" />
        </div>
        <div className="container-x relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6 xl:col-span-5">
            <p className="eyebrow animate-fade-up">APEX AUTO CLUB · Win big. Drive different.</p>
            <h1 className="mt-5 animate-fade-up text-6xl font-bold leading-[0.88] sm:text-7xl xl:text-8xl" style={{ animationDelay: "80ms" }}>
              Your dream car could be <span className="text-gold-gradient">one entry away.</span>
            </h1>
            <p className="mt-6 max-w-lg animate-fade-up text-lg text-white/70" style={{ animationDelay: "160ms" }}>
              Pick a car, choose how many entries you want{freeRoute ? " — or enter free by post —" : ""} and get your entry numbers
              instantly. Every competition has a fixed number of entries, a fixed closing date and a published, audited draw.
            </p>
            <div className="mt-9 flex animate-fade-up flex-wrap gap-4" style={{ animationDelay: "240ms" }}>
              <Link href="/competitions" className="btn-gold">
                Enter competitions
              </Link>
              <Link href="/how-it-works" className="btn-outline">
                How it works
              </Link>
            </div>
            <dl className="mt-12 grid max-w-lg animate-fade-up grid-cols-3 gap-6 border-t border-white/10 pt-6" style={{ animationDelay: "320ms" }}>
              {[
                ["Capped", "entries per car"],
                [freeRoute ? "Free" : "Fair", freeRoute ? "postal entry route" : "entry rules"],
                ["Audited", "winner selection"],
              ].map(([a, b]) => (
                <div key={b}>
                  <dt className="font-display text-2xl font-semibold uppercase text-gold">{a}</dt>
                  <dd className="text-xs uppercase tracking-wider text-white/50">{b}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative lg:col-span-6 xl:col-span-7">
            <div className="absolute inset-x-[10%] bottom-[12%] h-24 rounded-full bg-gold/20 blur-3xl" />
            <CarArt style="supercar" accent="#C9A45C" className="relative w-full animate-drive drop-shadow-[0_30px_40px_rgba(0,0,0,0.8)]" title="Gold sports car illustration" />
          </div>
        </div>
      </section>

      {/* FEATURED */}
      <section className="container-x mt-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading eyebrow="Featured competitions" title="This week's garage" intro="Hand-picked performance cars, inspected and ready for their next owner." />
          <Link href="/competitions" className="btn-outline self-start md:self-auto">
            View all competitions
          </Link>
        </div>
        <div className="mt-12 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {featured.slice(0, 3).map((c) => (
            <CompetitionCard key={c.id} c={c} />
          ))}
          {featured.length === 0 && <p className="text-white/60">New competitions are being prepared. Join the newsletter to hear first.</p>}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-x mt-28">
        <SectionHeading eyebrow="How it works" title="Four steps to the keys" />
        <div className="mt-12">
          <HowItWorks model={settings.entryModel} />
        </div>
        {freeRoute && (
          <p className="mt-6 text-sm text-white/60">
            No purchase necessary. <Link href="/free-entry" className="text-gold underline underline-offset-4">See how to enter for free</Link>.
          </p>
        )}
      </section>

      {/* WINNERS */}
      <section className="container-x mt-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading eyebrow="Latest winners" title="Keys handed over" intro="Winners are shown with their consent. Every published result links to its draw record." />
          <Link href="/winners" className="btn-outline self-start md:self-auto">
            All winners
          </Link>
        </div>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {winners.map((w) => (
            <WinnerCard key={w.id} w={w} />
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="container-x mt-28">
        <SectionHeading eyebrow="Members" title="What our members say" />
        <div className="mt-12">
          <Testimonials items={testimonials} />
        </div>
      </section>

      {/* TRUST */}
      <section className="mt-28 border-y border-white/10 bg-charcoal/60 py-24">
        <div className="container-x grid gap-16 lg:grid-cols-3">
          <SectionHeading eyebrow="Trust & transparency" title="Built to be checked" intro="We publish the rules, the numbers and the draw records, so you never have to take our word for it." />
          <div className="lg:col-span-2">
            <TrustGrid />
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="container-x mt-24">
        <div className="grid items-center gap-10 border border-white/10 bg-gradient-to-r from-charcoal to-ink p-8 sm:p-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow">The Club list</p>
            <h2 className="mt-3 text-4xl font-bold sm:text-5xl">First to know. First to enter.</h2>
            <p className="mt-4 text-white/60">New car launches, draw dates and winner announcements — straight to your inbox.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
