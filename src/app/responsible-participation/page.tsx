import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/sections";

export const metadata: Metadata = { title: "Responsible participation", alternates: { canonical: "/responsible-participation" } };

export default function ResponsiblePage() {
  return (
    <>
      <PageHero eyebrow="Play it cool" title="Responsible participation" intro="Competitions should be fun. If they stop being fun, we want to help." />
      <section className="container-x mt-12">
        <div className="prose-apex">
          <h2>Our approach</h2>
          <ul>
            <li>Only spend what you can comfortably afford. Never enter to try to win back money.</li>
            <li>Every competition has a maximum number of entries per person.</li>
            <li>You must be 18 or over. We may ask for proof of age and identity before awarding a prize.</li>
            <li>You can always enter for free using our <Link href="/free-entry">free entry route</Link> where offered.</li>
          </ul>
          <h2>Tools we offer</h2>
          <ul>
            <li><strong>Spending limits</strong> — ask us to cap how much you can spend each month.</li>
            <li><strong>Time out</strong> — pause your account for a period of your choice.</li>
            <li><strong>Close your account</strong> — at any time, for any reason.</li>
          </ul>
          <p>To use any of these, <Link href="/contact">contact us</Link> from the email address on your account.</p>
          <h2>Getting support</h2>
          <p>If you&apos;re worried about your spending, free, confidential help is available from organisations such as GamCare (gamcare.org.uk), the National Gambling Helpline on 0808 8020 133, and StepChange for debt advice (stepchange.org).</p>
        </div>
      </section>
    </>
  );
}
