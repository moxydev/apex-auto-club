import Link from "next/link";
import { notFound } from "next/navigation";
import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, Flash, statusTone } from "@/components/admin/ui";
import { dateTime, money } from "@/lib/format";
import { addOrderNote, refundOrder } from "../actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb } = await adminCtx("support");
  const [{ data: o }, { data: entries }, { data: refunds }] = await Promise.all([
    sb.from("orders").select("*, order_items(*, competitions(title, slug))").eq("id", id).maybeSingle(),
    sb.from("entries").select("entry_number, is_eligible, ineligible_reason, competitions(title)").eq("order_id", id).order("entry_number"),
    sb.from("refunds").select("*").eq("order_id", id).order("created_at"),
  ]);
  if (!o) notFound();
  const refunded = (refunds ?? []).reduce((n: number, r: any) => n + r.amount_pence, 0);
  const b = o.billing || {};
  const stripeBase = o.is_test ? "https://dashboard.stripe.com/test" : "https://dashboard.stripe.com";

  return (
    <>
      <AdminHeader title={o.order_number} intro={`${o.email} · ${dateTime(o.created_at)}`} />
      <Flash msg={sp.msg} error={sp.error} />
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-6 xl:col-span-2">
          <div className="flex flex-wrap gap-2">
            <Badge tone={statusTone(o.status)}>{o.status.replace("_", " ")}</Badge>
            {o.is_test && <Badge>test mode</Badge>}
          </div>
          <table className="table-apex mt-5">
            <thead><tr><th>Competition</th><th>Qty</th><th>Unit</th><th>Answer</th></tr></thead>
            <tbody>
              {o.order_items.map((i: any) => (
                <tr key={i.id}>
                  <td><Link href={`/admin/competitions/${i.competition_id}`} className="hover:text-gold">{i.competitions?.title}</Link></td>
                  <td>{i.quantity}</td>
                  <td>{money(i.unit_price_pence)}</td>
                  <td>{i.answer_correct == null ? "—" : i.answer_correct ? <Badge tone="green">correct</Badge> : <Badge tone="red">incorrect</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-5 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <div><dt className="text-white/45">Subtotal</dt><dd>{money(o.subtotal_pence)}</dd></div>
            <div><dt className="text-white/45">Discount</dt><dd>{money(o.discount_pence)} {o.discount_code && `(${o.discount_code})`}</dd></div>
            <div><dt className="text-white/45">Total</dt><dd className="text-gold">{money(o.total_pence)}</dd></div>
            <div><dt className="text-white/45">Refunded</dt><dd>{money(refunded)}</dd></div>
          </dl>
          {o.notes && <p className="mt-4 border border-amber-400/30 bg-amber-400/5 p-3 text-sm text-amber-100">{o.notes}</p>}
          <h3 className="mt-8 text-xl font-semibold">Entry numbers</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(entries ?? []).length === 0 && <span className="text-sm text-white/50">None allocated.</span>}
            {(entries ?? []).map((e: any) => (
              <span key={e.entry_number + e.competitions?.title} title={e.ineligible_reason ?? e.competitions?.title} className={`border px-2 py-0.5 font-mono text-xs ${e.is_eligible ? "border-white/15" : "border-red-500/40 text-red-300 line-through"}`}>#{e.entry_number}</span>
            ))}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="card p-6 text-sm">
            <h3 className="text-xl font-semibold">Billing</h3>
            <p className="mt-2 text-white/70">{b.fullName}<br />{b.addressLine1}<br />{b.addressLine2 && <>{b.addressLine2}<br /></>}{b.city} {b.postcode}<br />{b.phone}</p>
            <p className="mt-3 text-xs text-white/45">Terms accepted {dateTime(o.terms_accepted_at)}</p>
            {o.stripe_payment_intent && <a href={`${stripeBase}/payments/${o.stripe_payment_intent}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-gold underline">View in Stripe</a>}
          </section>

          {["paid", "partially_refunded", "needs_attention"].includes(o.status) && (
            <section className="card p-6">
              <h3 className="text-xl font-semibold">Issue refund</h3>
              <form action={refundOrder} className="mt-4 space-y-3">
                <input type="hidden" name="orderId" value={o.id} />
                <div><label className="label" htmlFor="r-amt">Amount (£)</label><input id="r-amt" name="amount" type="number" step="0.01" defaultValue={((o.total_pence - refunded) / 100).toFixed(2)} className="input" /></div>
                <div><label className="label" htmlFor="r-reason">Reason</label><input id="r-reason" name="reason" required className="input" /></div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="voidEntries" defaultChecked className="accent-[#C9A45C]" /> Remove this order&apos;s entries from the draw</label>
                <button className="btn-outline w-full">Refund via Stripe</button>
              </form>
            </section>
          )}

          <section className="card p-6">
            <h3 className="text-xl font-semibold">Internal note</h3>
            <form action={addOrderNote} className="mt-3 space-y-3">
              <input type="hidden" name="orderId" value={o.id} />
              <textarea name="note" rows={3} defaultValue={o.notes ?? ""} className="input" />
              <button className="btn-ghost px-0">Save note</button>
            </form>
          </section>

          {(refunds ?? []).length > 0 && (
            <section className="card p-6 text-sm">
              <h3 className="text-xl font-semibold">Refund history</h3>
              <ul className="mt-3 space-y-2">
                {(refunds ?? []).map((r: any) => <li key={r.id}>{money(r.amount_pence)} — {r.reason} <span className="text-white/40">({dateTime(r.created_at)})</span></li>)}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
