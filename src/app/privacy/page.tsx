import type { Metadata } from "next";
import { getSettings } from "@/lib/data";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <LegalPage title="Privacy policy" updated="[date]">
      <h2>Who we are</h2>
      <p>{s.companyName} is the data controller for personal data collected through this website. Contact: {s.contactEmail}. [Add ICO registration number.]</p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account data</strong>: name, email, date of birth, region, address and phone number.</li>
        <li><strong>Order data</strong>: competitions entered, entry numbers, amounts paid, billing address. Card details are handled by Stripe — we never receive your full card number or security code.</li>
        <li><strong>Communications</strong>: messages you send us and your marketing preferences.</li>
        <li><strong>Technical data</strong>: IP address, device and browser information, essential cookies.</li>
      </ul>
      <h2>Why we use it (lawful basis)</h2>
      <ul>
        <li>To run competitions and process entries — <em>contract</em>.</li>
        <li>To verify age and eligibility and prevent fraud — <em>legal obligation</em> and <em>legitimate interests</em>.</li>
        <li>To send marketing emails and basket reminders — <em>consent</em>, which you can withdraw at any time.</li>
        <li>To publish winner details — <em>consent</em>.</li>
      </ul>
      <h2>Who we share it with</h2>
      <p>Stripe (payments), Supabase (database hosting), our email provider, and professional advisers. [List processors and any international transfers with safeguards.]</p>
      <h2>How long we keep it</h2>
      <p>[Specify retention periods — e.g. order and draw records for 6 years for accounting and audit purposes.]</p>
      <h2>Your rights</h2>
      <p>You have the right to access, correct, delete, restrict or object to processing of your data, and to data portability. You may complain to the Information Commissioner&apos;s Office (ico.org.uk).</p>
    </LegalPage>
  );
}
