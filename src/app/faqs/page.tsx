import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { PageHero } from "@/components/sections";

export const metadata: Metadata = { title: "FAQs", description: "Answers to common questions about APEX AUTO CLUB competitions.", alternates: { canonical: "/faqs" } };

export default async function FaqPage() {
  const s = await getSettings();
  const faqs: { q: string; a: string }[] = [
    { q: "Who can enter?", a: `You must be ${s.minAge} or over and live in ${s.allowedRegions.map((r) => r.replace("_", " ")).join(", ")}. Employees of APEX AUTO CLUB and their households cannot enter. Full eligibility rules are in our terms.` },
    ...(s.entryModel === "paid_with_free_route"
      ? [{ q: "Can I enter for free?", a: "Yes. Every competition with paid entry also has a free postal entry route. You can make 1 free postal entry per person per competition. It goes into the same draw with the same chance of winning as a paid entry. See the Free Entry page for instructions." }]
      : []),
    ...(s.entryModel === "skill_based"
      ? [{ q: "What happens if I answer the question incorrectly?", a: s.wrongAnswerPolicy === "entry_ineligible" ? "Your entries will not be included in the selection. This is explained before you buy and in the competition terms." : "You won't be able to complete your purchase until you answer correctly." }]
      : []),
    { q: "How many entries can I buy?", a: "Each competition shows a maximum number of entries per person. This keeps competitions fair and is enforced at checkout." },
    { q: "When do I get my entry numbers?", a: "Immediately after your payment is confirmed. They appear in your account under My Entries and in your confirmation email." },
    { q: "What happens if a competition doesn't sell out?", a: "It still closes at the published date and time, and the draw goes ahead as set out in the competition terms. We don't extend closing dates except in the limited circumstances described in our terms." },
    { q: "How is the winner chosen?", a: "The method for each competition is published on its page. Every step of the selection — closure, eligibility checks, method, winning number and publication — is recorded in an audit log and published on our winners page." },
    { q: "Is there a cash alternative?", a: "Where a cash alternative is offered, the amount is shown on the competition page." },
    { q: "Can I get a refund?", a: "Entries are generally non-refundable once allocated, except where required by law or our refund policy (for example if a competition is cancelled). See our refund policy." },
    { q: "Is my payment secure?", a: "Yes. Payments are processed by Stripe, a PCI-DSS Level 1 certified provider. We never see or store your full card number or security code." },
    { q: "How do I set limits or take a break?", a: "Contact us and we can set a spending limit or close your account for a period you choose. See our Responsible Participation page." },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero eyebrow="Help" title="Frequently asked questions" />
      <section className="container-x mt-12 max-w-4xl">
        <div className="divide-y divide-white/10 border-y border-white/10">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-xl uppercase tracking-wide">
                {f.q}
                <span className="text-2xl text-gold transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 max-w-3xl text-white/65">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-10 text-white/60">Still stuck? <Link href="/contact" className="text-gold underline underline-offset-4">Contact our team</Link>.</p>
      </section>
    </>
  );
}
