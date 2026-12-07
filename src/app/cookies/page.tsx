import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Cookie policy", alternates: { canonical: "/cookies" } };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie policy" updated="[date]">
      <h2>What cookies are</h2>
      <p>Cookies are small files stored on your device. We also use similar browser storage (localStorage) for your basket.</p>
      <h2>Strictly necessary</h2>
      <table className="table-apex">
        <thead><tr><th>Name</th><th>Purpose</th><th>Duration</th></tr></thead>
        <tbody>
          <tr><td>sb-*-auth-token</td><td>Keeps you signed in (Supabase)</td><td>Session / up to 1 week</td></tr>
          <tr><td>apex_basket_v1 (localStorage)</td><td>Remembers your basket</td><td>Until cleared</td></tr>
          <tr><td>apex_cookie_consent</td><td>Remembers your cookie choice</td><td>6 months</td></tr>
          <tr><td>apex_ref</td><td>Records which member referred you</td><td>30 days</td></tr>
          <tr><td>__stripe_mid, __stripe_sid</td><td>Fraud prevention during checkout (Stripe)</td><td>1 year / 30 minutes</td></tr>
        </tbody>
      </table>
      <h2>Optional cookies</h2>
      <p>If you choose &ldquo;Accept all&rdquo;, we may use analytics and social media pixels (for example Meta or TikTok) to measure campaigns. These are not loaded unless you consent. [Update this list when any are added.]</p>
      <h2>Changing your choice</h2>
      <p>Clear this site&apos;s cookies in your browser and the banner will appear again.</p>
    </LegalPage>
  );
}
