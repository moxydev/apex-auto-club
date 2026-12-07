import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { PageHero } from "@/components/sections";

export const metadata: Metadata = { title: "Free entry route", description: "How to enter APEX AUTO CLUB competitions free of charge by post.", alternates: { canonical: "/free-entry" } };

export default async function FreeEntryPage() {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="No purchase necessary" title="Enter for free" intro="You can enter any of our competitions free by post. Free entries are entered into the same draw as paid entries and have exactly the same chance of winning." />
      <section className="container-x mt-12 grid gap-10 lg:grid-cols-3">
        <div className="prose-apex lg:col-span-2">
          <h2>How to send a free entry</h2>
          <ol>
            <li>Write on an unenclosed postcard (or in a letter) your <strong>full name</strong>, <strong>address</strong>, <strong>date of birth</strong>, <strong>phone number</strong>, <strong>the email address registered to your APEX AUTO CLUB account</strong> and <strong>the competition you want to enter</strong>.</li>
            {s.entryModel === "skill_based" && <li>Include your answer to the competition question.</li>}
            <li>Send it by first or second class post to the address on the right.</li>
            <li><strong>One free postal entry per person per competition.</strong> Further postcards from the same person (matched by name, address or email) for the same competition will not be entered.</li>
            <li>One entry per postcard or envelope. Bulk entries in one envelope will not be accepted.</li>
            <li>Your entry must be received before the competition closes. Entries received after closing will not be entered.</li>
          </ol>
          <h2>What happens next</h2>
          <p>We log every postal entry on the day it is received, allocate an entry number and email you to confirm. Your number appears in your account alongside any online entries. Free entries count towards the maximum entries per person.</p>
          <p>We cannot accept responsibility for entries lost or delayed in the post. Proof of posting is not proof of receipt.</p>
          <p className="text-sm text-white/45">[Template wording — confirm with your solicitor that the free route is genuinely comparable to paid entry for your chosen legal structure.]</p>
        </div>
        <aside className="card h-fit border-gold/40 p-6">
          <h2 className="eyebrow">Postal entry address</h2>
          <p className="mt-3 whitespace-pre-line font-display text-2xl uppercase leading-tight">{s.freeEntryPostalAddress}</p>
        </aside>
      </section>
    </>
  );
}
