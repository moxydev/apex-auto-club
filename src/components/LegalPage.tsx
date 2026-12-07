import { PageHero } from "./sections";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} />
      <section className="container-x mt-12">
        <div className="mb-10 max-w-3xl border border-amber-400/40 bg-amber-400/5 p-5 text-sm text-amber-100">
          <strong className="block font-display text-base uppercase tracking-wider text-amber-300">Draft template — not legal advice</strong>
          This document is a starting template only. It must be reviewed and completed by a qualified solicitor familiar with UK prize
          competition, consumer and data protection law before the site accepts real entries or payments.
        </div>
        <article className="prose-apex">
          <p className="text-sm text-white/40">Last updated: {updated}</p>
          {children}
        </article>
      </section>
    </>
  );
}
