import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { PageHero } from "@/components/sections";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = { title: "Contact us", description: "Get in touch with the APEX AUTO CLUB team.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to the team" intro="Questions about a competition, your entries or a prize? We're here to help." />
      <section className="container-x mt-14 grid gap-12 lg:grid-cols-3">
        <div className="space-y-8 text-sm">
          <div>
            <h2 className="eyebrow">Email</h2>
            <a href={`mailto:${s.contactEmail}`} className="mt-2 block text-lg text-white hover:text-gold">{s.contactEmail}</a>
          </div>
          {s.contactPhone && (
            <div>
              <h2 className="eyebrow">Phone</h2>
              <p className="mt-2 text-lg">{s.contactPhone}</p>
            </div>
          )}
          <div>
            <h2 className="eyebrow">Registered office</h2>
            <p className="mt-2 text-white/70">{s.companyName}<br />{s.registeredAddress}<br />Company no. {s.companyNumber}</p>
          </div>
          <div>
            <h2 className="eyebrow">Free postal entries</h2>
            <p className="mt-2 text-white/70">{s.freeEntryPostalAddress}</p>
          </div>
        </div>
        <div className="lg:col-span-2"><ContactForm /></div>
      </section>
    </>
  );
}
