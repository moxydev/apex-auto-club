import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fulfillCheckoutSession } from "@/lib/orders";
import { money } from "@/lib/format";
import { ClearBasket } from "@/components/ClearBasket";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ session_id?: string; order?: string }> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/account/login?next=/account");

  let orderId = sp.order ?? null;
  let status = "paid";
  if (sp.session_id) {
    // Server-side verification with Stripe (the webhook also does this; both are idempotent).
    const r = await fulfillCheckoutSession(sp.session_id).catch((e) => {
      console.error(e);
      return { orderId: null, status: "error" };
    });
    orderId = r.orderId;
    status = r.status;
  }
  const sb = await createClient();
  const { data: order } = orderId ? await sb.from("orders").select("*").eq("id", orderId).eq("user_id", user.id).maybeSingle() : { data: null };
  const { data: entries } = order
    ? await sb.from("entries").select("entry_number, is_eligible, competitions(title)").eq("order_id", order.id).order("entry_number")
    : { data: [] as any[] };

  const groups = new Map<string, { numbers: number[]; eligible: boolean }>();
  for (const e of (entries ?? []) as any[]) {
    const t = e.competitions?.title ?? "Competition";
    const g = groups.get(t) ?? { numbers: [], eligible: true };
    g.numbers.push(e.entry_number);
    g.eligible = g.eligible && e.is_eligible;
    groups.set(t, g);
  }

  return (
    <section className="container-x py-16">
      {order && order.status === "paid" ? <ClearBasket /> : null}
      <p className="eyebrow">Order {order?.order_number ?? ""}</p>
      <h1 className="mt-3 text-6xl font-bold">
        {order?.status === "paid" ? "You're in." : status === "needs_attention" ? "We're checking your order" : "Processing payment…"}
      </h1>
      {order?.is_test && <p className="mt-4 inline-block border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs text-amber-200">TEST MODE — no real payment was taken</p>}
      {order?.status === "paid" && (
        <>
          <p className="mt-4 max-w-xl text-white/65">Your entries are confirmed and a confirmation email is on its way. Total paid: {money(order.total_pence)}.</p>
          <div className="mt-10 space-y-5">
            {Array.from(groups.entries()).map(([title, g]) => (
              <div key={title} className="card p-6">
                <h2 className="text-2xl font-semibold">{title}</h2>
                {!g.eligible && <p className="mt-1 text-sm text-red-300">Your answer to the qualifying question was incorrect, so these entries are not eligible for the draw.</p>}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {g.numbers.map((n) => <span key={n} className="border border-gold/40 px-2 py-1 font-mono text-sm text-gold">#{n}</span>)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {status === "needs_attention" && <p className="mt-4 max-w-xl text-white/65">Your payment was received but we couldn&apos;t allocate all entries (the competition may have just sold out). Our team has been alerted and will refund you or contact you shortly.</p>}
      {order && order.status === "pending" && <p className="mt-4 text-white/65">We&apos;re waiting for confirmation from the payment provider. Refresh in a moment or check My Account.</p>}
      <div className="mt-10 flex flex-wrap gap-4">
        <Link href="/account" className="btn-gold">View my entries</Link>
        <Link href="/competitions" className="btn-outline">More competitions</Link>
      </div>
    </section>
  );
}
