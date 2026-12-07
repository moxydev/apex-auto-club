import type { Metadata } from "next";
import Link from "next/link";
import { getProfile } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { isSupabaseConfigured, stripeMode } from "@/lib/config";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const sp = await searchParams;
  const [profile, settings] = await Promise.all([getProfile(), getSettings()]);
  const mode = stripeMode();
  const liveBlocked = mode === "live" && !(settings.paidEntriesEnabled && settings.livePaymentsApproved && settings.legalReviewConfirmedAt);

  return (
    <section className="container-x py-12">
      <p className="eyebrow">Secure checkout</p>
      <h1 className="mt-2 text-5xl font-bold">Checkout</h1>
      {sp.cancelled && <p className="mt-6 border border-white/15 px-4 py-3 text-sm text-white/70">Payment was cancelled. Your basket has been kept.</p>}
      {mode === "test" && (
        <p className="mt-6 border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          <strong>TEST MODE.</strong> No real money will be taken. Use Stripe test card 4242 4242 4242 4242, any future expiry and any CVC.
        </p>
      )}

      <div className="mt-10">
        {!isSupabaseConfigured ? (
          <Notice title="Checkout unavailable in demo mode">Connect Supabase and Stripe test keys (see README) to enable checkout.</Notice>
        ) : !profile ? (
          <Notice title="Sign in to continue">
            You need an account so we can allocate your entry numbers and verify eligibility.
            <div className="mt-6 flex gap-3">
              <Link href="/account/login?next=/checkout" className="btn-gold">Sign in</Link>
              <Link href="/account/register" className="btn-outline">Create account</Link>
            </div>
          </Notice>
        ) : settings.entryModel === "free_only" ? (
          <Notice title="Paid entry is not available">All current competitions are free to enter. <Link href="/free-entry" className="text-gold underline">See how to enter</Link>.</Notice>
        ) : mode === "none" ? (
          <Notice title="Payments not configured">The site operator needs to add Stripe keys before checkout can open.</Notice>
        ) : liveBlocked ? (
          <Notice title="Paid entries are not open yet">Paid entry will open once our legal review and payment approval are complete. You can still <Link href="/free-entry" className="text-gold underline">enter for free</Link>.</Notice>
        ) : (
          <CheckoutForm
            profile={{ name: [profile.first_name, profile.last_name].filter(Boolean).join(" "), email: profile.email, addressLine1: profile.address_line1 ?? "", addressLine2: profile.address_line2 ?? "", city: profile.city ?? "", postcode: profile.postcode ?? "", phone: profile.phone ?? "" }}
            minAge={settings.minAge}
            freeRoute={settings.entryModel === "paid_with_free_route"}
          />
        )}
      </div>
    </section>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card max-w-2xl p-8">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="mt-3 text-white/65">{children}</div>
    </div>
  );
}
