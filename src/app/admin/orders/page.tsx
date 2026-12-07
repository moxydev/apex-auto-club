import Link from "next/link";
import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, statusTone } from "@/components/admin/ui";
import { dateTime, money } from "@/lib/format";

const STATUSES = ["all", "paid", "pending", "needs_attention", "refunded", "partially_refunded", "cancelled", "failed"];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const { sb } = await adminCtx("support");
  const page = Math.max(1, Number(sp.page) || 1);
  const per = 50;
  let q = sb.from("orders").select("id, order_number, email, total_pence, discount_code, referral_code, status, is_test, created_at", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * per, page * per - 1);
  if (sp.status && sp.status !== "all") q = q.eq("status", sp.status);
  if (sp.q) {
    const term = sp.q.replace(/[%,()]/g, "");
    q = q.or(`email.ilike.%${term}%,order_number.ilike.%${term}%`);
  }
  const { data, count } = await q;
  const pages = Math.ceil((count ?? 0) / per);

  return (
    <>
      <AdminHeader title="Orders & payments" intro="Every order and its payment status. Open an order to issue a refund." />
      <form className="mb-6 flex flex-wrap gap-3">
        <select name="status" defaultValue={sp.status ?? "all"} className="input w-auto">
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <input name="q" defaultValue={sp.q} placeholder="Email or order number" className="input w-64" />
        <button className="btn-outline px-5 py-2.5">Filter</button>
        <Link href={`/api/admin/export?type=orders`} className="btn-ghost px-3">Export CSV</Link>
      </form>
      <div className="card overflow-x-auto">
        <table className="table-apex">
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Code / referral</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {(data ?? []).map((o: any) => (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`} className="hover:text-gold">{o.order_number}</Link></td>
                <td>{o.email}</td>
                <td>{money(o.total_pence)} {o.is_test && <Badge>test</Badge>}</td>
                <td className="text-xs text-white/50">{o.discount_code ?? "—"} / {o.referral_code ?? "—"}</td>
                <td><Badge tone={statusTone(o.status)}>{o.status.replace("_", " ")}</Badge></td>
                <td className="text-white/60">{dateTime(o.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex gap-2 text-sm">
          {Array.from({ length: pages }, (_, i) => (
            <Link key={i} href={`/admin/orders?page=${i + 1}&status=${sp.status ?? "all"}&q=${sp.q ?? ""}`} className={`border px-3 py-1 ${page === i + 1 ? "border-gold text-gold" : "border-white/15"}`}>{i + 1}</Link>
          ))}
        </div>
      )}
    </>
  );
}
