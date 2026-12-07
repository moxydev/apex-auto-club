import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { fulfillCheckoutSession } from "@/lib/orders";
import { createAdminClient } from "@/lib/supabase/server";

// Stripe → our server. The signature is verified, so these events can be trusted.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });
  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch (err) {
    console.error("Webhook signature verification failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const sb = createAdminClient();
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const s = event.data.object as Stripe.Checkout.Session;
        await fulfillCheckoutSession(s.id);
        break;
      }
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed": {
        const s = event.data.object as Stripe.Checkout.Session;
        await sb
          .from("orders")
          .update({ status: event.type === "checkout.session.expired" ? "cancelled" : "failed" })
          .eq("stripe_session_id", s.id)
          .eq("status", "pending");
        break;
      }
      case "charge.refunded": {
        // Covers refunds made directly in the Stripe dashboard.
        const ch = event.data.object as Stripe.Charge;
        const pi = typeof ch.payment_intent === "string" ? ch.payment_intent : ch.payment_intent?.id;
        if (pi) {
          const full = ch.amount_refunded >= ch.amount;
          const { data: order } = await sb.from("orders").select("id").eq("stripe_payment_intent", pi).maybeSingle();
          if (order) {
            await sb.from("orders").update({ status: full ? "refunded" : "partially_refunded" }).eq("id", order.id);
            if (full) await sb.from("entries").update({ is_eligible: false, ineligible_reason: "Order refunded" }).eq("order_id", order.id);
          }
        }
        break;
      }
    }
  } catch (err) {
    console.error("Webhook handler error", event.type, err);
    return NextResponse.json({ error: "Handler error" }, { status: 500 }); // Stripe will retry
  }
  return NextResponse.json({ received: true });
}
