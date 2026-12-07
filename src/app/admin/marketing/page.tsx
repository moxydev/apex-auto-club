import Link from "next/link";
import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, Flash, Stat } from "@/components/admin/ui";
import { getSettings } from "@/lib/data";
import { dateOnly, money, num } from "@/lib/format";
import { social } from "@/lib/config";
import { createDiscount, savePromoBanner, toggleDiscount } from "./actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminMarketing({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const sp = await searchParams;
  const { sb } = await adminCtx("manager");
  const settings = await getSettings();
  const [{ data: codes }, { count: subs }, { data: refOrders }] = await Promise.all([
    sb.from("discount_codes").select("*").order("created_at", { ascending: false }),
    sb.from("newsletter_subscribers").select("id", { count: "exact", head: true }).is("unsubscribed_at", null),
    sb.from("orders").select("referral_code, total_pence").eq("status", "paid").not("referral_code", "is", null),
  ]);
  const refs = new Map<string, { orders: number; revenue: number }>();
  for (const o of (refOrders ?? []) as any[]) {
    const r = refs.get(o.referral_code) ?? { orders: 0, revenue: 0 };
    r.orders++;
    r.revenue += o.total_pence;
    refs.set(o.referral_code, r);
  }
  const { data: referrers } = refs.size ? await sb.from("profiles").select("referral_code, email").in("referral_code", Array.from(refs.keys())) : { data: [] as any[] };
  const who = new Map((referrers ?? []).map((r: any) => [r.referral_code, r.email]));

  return (
    <>
      <AdminHeader title="Marketing" intro="Discount codes, promotional banner, referrals, newsletter and social links." />
      <Flash msg={sp.msg} error={sp.error} />
      <section id="banner" className="card mb-8 border-gold/40 p-6">
        <h2 className="text-2xl font-semibold">Promotional banner</h2>
        <form action={savePromoBanner} className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2"><label className="label">Text</label><input name="text" defaultValue={settings.promoBannerText ?? ""} className="input" /></div>
          <div><label className="label">Link (/path or https://)</label><input name="link" defaultValue={settings.promoBannerLink ?? ""} className="input" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={settings.promoBannerEnabled} className="accent-[#C9A45C]" /> Show banner</label>
          <div className="md:col-span-3"><button className="btn-gold px-5 py-2.5">Save banner</button></div>
        </form>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Newsletter subscribers" value={num(subs ?? 0)} sub="Opted in" />
        <Stat label="Referred paid orders" value={num((refOrders ?? []).length)} />
        <div className="card flex flex-col justify-center gap-2 p-5 text-sm">
          <Link href="/api/admin/export?type=newsletter" className="text-gold underline">Export subscribers (CSV)</Link>
          <span className="text-xs text-white/40">Import into Mailchimp, Klaviyo, etc.</span>
        </div>
      </div>


      <section className="card mt-8 p-6">
        <h2 className="text-2xl font-semibold">Discount codes</h2>
        <form action={createDiscount} className="mt-4 grid gap-4 md:grid-cols-6">
          <div><label className="label">Code</label><input name="code" className="input uppercase" /></div>
          <div><label className="label">Type</label><select name="type" className="input"><option value="percent">% off</option><option value="amount">£ off</option></select></div>
          <div><label className="label">Value</label><input name="value" type="number" step="0.01" className="input" /></div>
          <div><label className="label">Max uses</label><input name="maxRedemptions" type="number" className="input" /></div>
          <div><label className="label">Expires</label><input name="expiresAt" type="date" className="input" /></div>
          <div className="flex items-end"><button className="btn-gold w-full px-4 py-3">Create</button></div>
          <div className="md:col-span-6"><label className="label">Description (internal)</label><input name="description" className="input" /></div>
        </form>
        <table className="table-apex mt-6">
          <thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Expires</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {(codes ?? []).map((c: any) => (
              <tr key={c.code}>
                <td className="font-mono">{c.code}<div className="text-xs text-white/40">{c.description}</div></td>
                <td>{c.percent_off ? `${c.percent_off}%` : money(c.amount_off_pence)}</td>
                <td>{c.redemptions}{c.max_redemptions ? ` / ${c.max_redemptions}` : ""}</td>
                <td className="text-white/60">{c.expires_at ? dateOnly(c.expires_at) : "—"}</td>
                <td>{c.active ? <Badge tone="green">active</Badge> : <Badge>off</Badge>}</td>
                <td><form action={toggleDiscount}><input type="hidden" name="code" value={c.code} /><input type="hidden" name="active" value={String(c.active)} /><button className="text-xs text-gold">{c.active ? "Disable" : "Enable"}</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card mt-8 p-6">
        <h2 className="text-2xl font-semibold">Referrals</h2>
        <p className="mt-1 text-sm text-white/50">Every customer has a link like <code>/?ref=CODE</code>. Paid orders placed within 30 days of clicking are attributed here.</p>
        <table className="table-apex mt-4">
          <thead><tr><th>Referrer</th><th>Code</th><th>Paid orders</th><th>Revenue</th></tr></thead>
          <tbody>
            {refs.size === 0 && <tr><td colSpan={4} className="text-white/50">No referred orders yet.</td></tr>}
            {Array.from(refs).map(([code, r]) => (
              <tr key={code}><td>{who.get(code) ?? "—"}</td><td className="font-mono">{code}</td><td>{r.orders}</td><td>{money(r.revenue)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card mt-8 p-6 text-sm">
        <h2 className="text-2xl font-semibold">Social channels</h2>
        <p className="mt-2 text-white/60">Set via environment variables (NEXT_PUBLIC_INSTAGRAM_URL, NEXT_PUBLIC_FACEBOOK_URL, NEXT_PUBLIC_TIKTOK_URL). Every competition page has Open Graph tags so links shared on Instagram, Facebook and TikTok show the car, title and closing date.</p>
        <ul className="mt-3 space-y-1 text-white/70">
          <li>Instagram: {social.instagram}</li>
          <li>Facebook: {social.facebook}</li>
          <li>TikTok: {social.tiktok}</li>
        </ul>
      </section>
    </>
  );
}
