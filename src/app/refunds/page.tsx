import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Refund policy", alternates: { canonical: "/refunds" } };

export default function RefundsPage() {
  return (
    <LegalPage title="Refund policy" updated="[date]">
      <h2>General position</h2>
      <p>Once entry numbers have been allocated, entries are generally non-refundable because the service (entry into a specific competition) has been fully performed with your agreement. [Solicitor to confirm wording under the Consumer Contracts Regulations 2013.]</p>
      <h2>When we will refund</h2>
      <ul>
        <li>If a competition is cancelled — full refund of all entries.</li>
        <li>If you were charged in error or more than once.</li>
        <li>If a competition reached its maximum entries before your payment was confirmed and we could not allocate your entries.</li>
        <li>Where required by law.</li>
      </ul>
      <h2>How refunds are paid</h2>
      <p>Refunds are made to the original payment method, usually within 5–10 working days. Refunded entries are removed from the draw.</p>
      <h2>Contact</h2>
      <p>Email us with your order number and we&apos;ll respond within two working days.</p>
    </LegalPage>
  );
}
