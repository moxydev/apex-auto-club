"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminCtx, logAdmin } from "@/lib/admin";
import { getStripe } from "@/lib/stripe";

export async function refundOrder(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const orderId = String(fd.get("orderId"));
  const reason = String(fd.get("reason") || "").trim().slice(0, 500);
  const amountPounds = Number(fd.get("amount"));
  const voidEntries = fd.get("voidEntries") === "on";
  const back = (q: string): never => redirect(`/admin/orders/${orderId}?${q}`);

  if (!reason) back("error=Enter+a+reason+for+the+refund");
  const { data: order } = await sb.from("orders").select("*").eq("id", orderId).single();
  if (!order) back("error=Order+not+found");
  const { data: prior } = await sb.from("refunds").select("amount_pence").eq("order_id", orderId);
  const already = (prior ?? []).reduce((n, r) => n + r.amount_pence, 0);
  const amount = Math.round(amountPounds * 100);
  if (!Number.isFinite(amount) || amount <= 0 || amount + already > order.total_pence) back("error=Invalid+refund+amount");

  let stripeRefundId: string | null = null;
  if (order.stripe_payment_intent) {
    try {
      const r = await getStripe().refunds.create(
        { payment_intent: order.stripe_payment_intent, amount, metadata: { order_id: orderId, reason } },
        { idempotencyKey: `refund-${orderId}-${already}-${amount}` },
      );
      stripeRefundId = r.id;
    } catch (e) {
      back(`error=${encodeURIComponent("Stripe refund failed: " + (e as Error).message)}`);
    }
  }
  await sb.from("refunds").insert({ order_id: orderId, amount_pence: amount, reason, stripe_refund_id: stripeRefundId, void_entries: voidEntries, created_by: profile.id });
  const full = amount + already >= order.total_pence;
  await sb.from("orders").update({ status: full ? "refunded" : "partially_refunded" }).eq("id", orderId);
  if (voidEntries) await sb.rpc("void_order_entries", { p_order_id: orderId, p_reason: `Refunded: ${reason}` });
  await logAdmin(sb, profile.id, "order_refunded", "order", orderId, { amount, voidEntries, stripeRefundId });
  revalidatePath(`/admin/orders/${orderId}`);
  back("msg=Refund+recorded");
}

export async function addOrderNote(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const orderId = String(fd.get("orderId"));
  const note = String(fd.get("note") || "").slice(0, 2000);
  await sb.from("orders").update({ notes: note }).eq("id", orderId);
  await logAdmin(sb, profile.id, "order_note", "order", orderId);
  revalidatePath(`/admin/orders/${orderId}`);
}
