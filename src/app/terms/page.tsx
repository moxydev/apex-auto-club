import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/data";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms & conditions", alternates: { canonical: "/terms" } };

export default async function TermsPage() {
  const s = await getSettings();
  const regions = s.allowedRegions.map((r) => r.replace("_", " ")).join(", ");
  return (
    <LegalPage title="Competition terms & conditions" updated="[date]">
      <h2>1. The promoter</h2>
      <p>The promoter is {s.companyName}, company number {s.companyNumber}, registered office {s.registeredAddress} (&ldquo;we&rdquo;, &ldquo;us&rdquo;). Contact: {s.contactEmail}.</p>

      <h2>2. Eligibility</h2>
      <ol>
        <li>Competitions are open to residents of {regions} aged {s.minAge} or over at the time of entry.</li>
        <li>Our employees, their immediate families and anyone professionally connected with the competition may not enter.</li>
        <li>We may require proof of age, identity and address before awarding a prize. Failure to provide it may result in disqualification.</li>
        <li>[Solicitor to confirm geographic restrictions, including any exclusion of Northern Ireland or other territories.]</li>
      </ol>

      <h2>3. How to enter</h2>
      <ol>
        <li>Entries may be purchased online through this website at the price shown on the competition page.</li>
        {s.entryModel === "paid_with_free_route" && (
          <li>A free entry route is available by post, as described on our <Link href="/free-entry">Free Entry</Link> page. Each person may make <strong>one</strong> free postal entry per competition. Free entries are entered into the same draw and have the same chance of winning as paid entries. [Solicitor to confirm the free-entry limit.]</li>
        )}
        {s.entryModel === "skill_based" && (
          <li>Each competition includes a question. {s.wrongAnswerPolicy === "entry_ineligible" ? "Entries with an incorrect answer will not be entered into the selection and will not be refunded." : "An entry may only be completed with a correct answer."} [Solicitor to confirm that the question is of sufficient difficulty to qualify as a genuine skill-based prize competition.]</li>
        )}
        <li>Each competition has a maximum total number of entries and a maximum number of entries per person, both shown on the competition page.</li>
        <li>An entry is only valid once payment has been confirmed (paid entries) or the postal entry has been received and logged (free entries).</li>
      </ol>

      <h2>4. Closing date</h2>
      <p>Each competition closes at the date and time shown on its page (UK time), or earlier if the maximum number of entries is reached. We will only change a closing date in the limited circumstances set out here: [solicitor to specify].</p>

      <h2>5. The prize</h2>
      <ol>
        <li>The prize is as described on the competition page, including make, model, year and specification.</li>
        <li>Where a cash alternative is stated, the winner may choose it instead of the vehicle.</li>
        <li>[Specify what is included — e.g. delivery, road tax, insurance, registration — and any responsibilities of the winner.]</li>
      </ol>

      <h2>6. Winner selection</h2>
      <ol>
        <li>The winner is selected using the method published on the competition page, after closure and eligibility checks.</li>
        <li>Each step is recorded in an audit log and the result is published on our <Link href="/winners#draws">winners page</Link>.</li>
        <li>The winner will be contacted using the details on their account within [X] days. If they cannot be reached within [Y] days, [specify what happens].</li>
      </ol>

      <h2>7. Cancellation</h2>
      <p>If a competition must be cancelled, all entrants will be refunded in full. [Solicitor to specify any minimum-entry or rollover conditions — these must be clear and fair.]</p>

      <h2>8. Publicity</h2>
      <p>We will only publish a winner&apos;s first name, general location, photographs or video with their consent.</p>

      <h2>9. Liability</h2>
      <p>Nothing in these terms limits liability for death or personal injury caused by negligence, fraud, or any other liability that cannot be excluded by law. [Solicitor to complete.]</p>

      <h2>10. Governing law</h2>
      <p>These terms are governed by the law of England and Wales. [Solicitor to confirm position for entrants in Scotland and Northern Ireland.]</p>
    </LegalPage>
  );
}
