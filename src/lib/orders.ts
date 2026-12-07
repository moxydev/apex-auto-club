import "server-only";
import { createAdminClient } from "./supabase/server";
import { getStripe } from "./stripe";
import { orderConfirmationEmail, sendEmail } from "./email";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Verifies a Stripe Checkout Session server-side and, if paid, allocates entry
 * numbers. Safe to call multiple times (from the webhook AND the success page):
 * allocation is idempotent in the database and the confirmation email is only
 * sent by whichever call first moves the order from "pending" to "paid".
 */
export async function fulfillCheckoutSession(sessionId: string): Promise<{ orderId: string | null; status: string }> {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const orderId = session.metadata?.order_id || session.client_reference_id;
  if (!orderId) return { orderId: null, status: "unknown" };
  if (session.payment_status !== "paid") return { orderId, status: "unpaid" };

  const sb = createAdminClient();
  const { data: order } = await sb.from("orders").select("*").eq("id", orderId).single();
  if (!order) return { orderId, status: "missing" };
  if (order.stripe_session_id !== session.id) return { orderId, status: "mismatch" };
  if (session.amount_total !== order.total_pence || session.currency !== "gbp") {
    await sb.from("orders").update({ status: "needs_attention", notes: `Amount mismatch: Stripe ${session.amount_total} ${session.currency}` }).eq("id", orderId);
    return { orderId, status: "needs_attention" };
  }
  if (order.status === "paid") return { orderId, status: "paid" };

  return allocateAndConfirm(orderId, typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null);
}

export async function allocateAndConfirm(orderId: string, paymentIntent: string | null) {
  const sb = createAdminClient();
  const { error: allocError } = await sb.rpc("allocate_entries", { p_order_id: orderId });
  if (allocError) {
    console.error("allocate_entries failed", orderId, allocError);
    await sb
      .from("orders")
      .update({ status: "needs_attention", stripe_payment_intent: paymentIntent, notes: `Allocation failed: ${allocError.message}. Refund required.` })
      .eq("id", orderId)
      .eq("status", "pending");
    return { orderId, status: "needs_attention" };
  }

  const { data: updated } = await sb
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString(), stripe_payment_intent: paymentIntent })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (updated) {
    await sb.from("saved_baskets").delete().eq("user_id", updated.user_id);
    const { data: entries } = await sb.from("entries").select("entry_number, is_eligible, competition_id, competitions(title)").eq("order_id", orderId).order("entry_number");
    const byComp = new Map<string, { title: string; numbers: number[]; eligible: boolean }>();
    for (const e of (entries ?? []) as any[]) {
      const g = byComp.get(e.competition_id) ?? { title: e.competitions?.title ?? "Competition", numbers: [] as number[], eligible: true };
      g.numbers.push(e.entry_number);
      g.eligible = g.eligible && e.is_eligible;
      byComp.set(e.competition_id, g);
    }
    await sendEmail({
      to: updated.email,
      subject: `Your APEX AUTO CLUB entries — ${updated.order_number}`,
      html: orderConfirmationEmail({
        orderNumber: updated.order_number,
        total: updated.total_pence,
        isTest: updated.is_test,
        lines: Array.from(byComp.values()).map((g) => ({ title: g.title, quantity: g.numbers.length, entryNumbers: g.numbers, eligible: g.eligible })),
      }),
    });
  }
  return { orderId, status: "paid" };
}
