import Link from "next/link";
import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, Stat, statusTone } from "@/components/admin/ui";
import { dateTime, money, num } from "@/lib/format";
import { getSettings } from "@/lib/data";
import { stripeMode } from "@/lib/config";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminOverview() {
  const { sb } = await adminCtx("support");
  const settings = await getSettings();
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [{ data: paid }, { data: recent }, { data: comps }, { count: customers }, { count: attention }, { count: unread }] = await Promise.all([
    sb.from("orders").select("total_pence, is_test, created_at").eq("status", "paid").gte("created_at", since),
    sb.from("orders").select("id, order_number, email, total_pence, status, is_test, created_at").order("created_at", { ascending: false }).limit(8),
    sb.from("competitions").select("id, title, status, entries_sold, max_entries, closes_at, is_demo").in("status", ["live", "scheduled", "sold_out"]).order("closes_at"),
    sb.from("profiles").select("id", { count: "exact", head: true }),
    sb.from("orders").select("id", { count: "exact", head: true }).eq("status", "needs_attention"),
    sb.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", false),
  ]);
  const live = (paid ?? []).filter((o: any) => !o.is_test).reduce((n: number, o: any) => n + o.total_pence, 0);
  const test = (paid ?? []).filter((o: any) => o.is_test).reduce((n: number, o: any) => n + o.total_pence, 0);
  const mode = stripeMode();

  const readiness = [
    { ok: !!settings.legalReviewConfirmedAt, label: "Independent legal review confirmed" },
    { ok: settings.livePaymentsApproved, label: "Payment provider has approved the business model" },
    { ok: settings.paidEntriesEnabled, label: "Paid entries switched on" },
    { ok: mode === "live", label: "Live Stripe keys installed" },
    { ok: !settings.companyNumber.includes("demo"), label: "Real company details entered" },
    { ok: !settings.freeEntryPostalAddress.includes("to be confirmed") || settings.entryModel !== "paid_with_free_route", label: "Free entry postal address set" },
  ];

  return (
    <>
      <AdminHeader title="Overview" intro="Last 30 days." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Live revenue (30d)" value={money(live)} tone="gold" />
        <Stat label="Test-mode revenue (30d)" value={money(test)} sub="Not real money" />
        <Stat label="Customers" value={num(customers ?? 0)} />
        <Stat label="Orders needing attention" value={String(attention ?? 0)} tone={attention ? "warn" : undefined} sub={unread ? `${unread} unread messages` : undefined} />
      </div>

      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="text-2xl font-semibold">Launch readiness</h2>
          <p className="mt-1 text-xs text-white/45">Payment mode: <strong className="text-white">{mode.toUpperCase()}</strong> · Entry model: <strong className="text-white">{settings.entryModel.replace(/_/g, " ")}</strong></p>
          <ul className="mt-4 space-y-2 text-sm">
            {readiness.map((r) => (
              <li key={r.label} className="flex items-center gap-3">
                <span className={r.ok ? "text-emerald-400" : "text-amber-400"}>{r.ok ? "✓" : "○"}</span>
                <span className={r.ok ? "text-white/80" : "text-white/55"}>{r.label}</span>
              </li>
            ))}
          </ul>
          <Link href="/admin/settings" className="mt-4 inline-block text-sm text-gold underline">Open settings</Link>
        </section>

        <section className="card p-6">
          <h2 className="text-2xl font-semibold">Active competitions</h2>
          <table className="table-apex mt-4">
            <thead><tr><th>Competition</th><th>Sold</th><th>Closes</th></tr></thead>
            <tbody>
              {(comps ?? []).map((c: any) => (
                <tr key={c.id}>
                  <td><Link href={`/admin/competitions/${c.id}`} className="hover:text-gold">{c.title}</Link> {c.is_demo && <Badge tone="amber">demo</Badge>}</td>
                  <td>{num(c.entries_sold)} / {num(c.max_entries)}</td>
                  <td className="text-white/60">{dateTime(c.closes_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card mt-8 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Recent orders</h2>
          <Link href="/admin/orders" className="text-sm text-gold underline">All orders</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table-apex mt-4">
            <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {(recent ?? []).map((o: any) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/orders/${o.id}`} className="hover:text-gold">{o.order_number}</Link></td>
                  <td>{o.email}</td>
                  <td>{money(o.total_pence)} {o.is_test && <Badge>test</Badge>}</td>
                  <td><Badge tone={statusTone(o.status)}>{o.status.replace("_", " ")}</Badge></td>
                  <td className="text-white/60">{dateTime(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
