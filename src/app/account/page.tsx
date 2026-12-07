import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, siteUrl } from "@/lib/config";
import { dateOnly, dateTime, effectiveStatus, money, statusLabel } from "@/lib/format";
import { logoutAction } from "./actions";
import { ProfileForm } from "@/components/forms/ProfileForm";
import { UpdatePasswordForm } from "@/components/forms/AuthForms";
import { getWinners } from "@/lib/data";
import { WinnerCard } from "@/components/sections";
import type { CompetitionStatus } from "@/lib/types";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

const TABS = [
  { id: "entries", label: "My entries" },
  { id: "orders", label: "Order history" },
  { id: "previous", label: "Previous competitions" },
  { id: "winners", label: "Winner announcements" },
  { id: "details", label: "Personal details" },
  { id: "settings", label: "Account settings" },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AccountPage({ searchParams }: { searchParams: Promise<{ tab?: string; error?: string }> }) {
  const sp = await searchParams;
  if (!isSupabaseConfigured) {
    return (
      <section className="container-x py-24">
        <h1 className="text-5xl font-bold">My account</h1>
        <p className="mt-4 max-w-xl text-white/60">Accounts are disabled in demo mode. Add your Supabase keys to <code>.env.local</code> and restart to enable registration, sign-in and the customer dashboard.</p>
      </section>
    );
  }
  const profile = await getProfile();
  if (!profile) redirect("/account/login?next=/account");
  const tab = TABS.some((t) => t.id === sp.tab) ? sp.tab! : "entries";
  const sb = await createClient();

  const [{ data: entries }, { data: orders }] = await Promise.all([
    sb
      .from("entries")
      .select("entry_number, is_eligible, ineligible_reason, source, created_at, competitions(id, slug, title, status, closes_at, opens_at, entries_sold, max_entries)")
      .eq("user_id", profile.id)
      .order("entry_number", { ascending: true }),
    sb.from("orders").select("*, order_items(quantity, unit_price_pence, competitions(title, slug))").eq("user_id", profile.id).order("created_at", { ascending: false }),
  ]);

  // Group entries by competition.
  const groups = new Map<string, { comp: any; numbers: { n: number; ok: boolean; source: string }[] }>();
  for (const e of (entries ?? []) as any[]) {
    const c = e.competitions;
    if (!c) continue;
    if (!groups.has(c.id)) groups.set(c.id, { comp: c, numbers: [] });
    groups.get(c.id)!.numbers.push({ n: e.entry_number, ok: e.is_eligible, source: e.source });
  }
  const isActive = (c: any) => {
    const s = effectiveStatus({ status: c.status, closesAt: c.closes_at, opensAt: c.opens_at, entriesSold: c.entries_sold, maxEntries: c.max_entries });
    return ["live", "scheduled", "sold_out"].includes(s);
  };
  const all = Array.from(groups.values());
  const active = all.filter((g) => isActive(g.comp));
  const previous = all.filter((g) => !isActive(g.comp));
  const winners = tab === "winners" ? (await getWinners(12)).filter((w) => !w.isDemo) : [];

  return (
    <section className="container-x py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="mt-2 text-5xl font-bold">Hello, {profile.first_name || "member"}</h1>
          <p className="mt-2 text-sm text-white/50">{active.length} active competition{active.length === 1 ? "" : "s"} · {orders?.length ?? 0} orders</p>
        </div>
        <form action={logoutAction}>
          <button className="btn-outline">Sign out</button>
        </form>
      </div>
      {sp.error === "forbidden" && <p className="mt-6 text-sm text-red-300">You don&apos;t have permission to view that page.</p>}

      <div className="mt-8 grid gap-10 lg:grid-cols-4">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Account sections">
          {TABS.map((t) => (
            <Link
              key={t.id}
              href={`/account?tab=${t.id}`}
              aria-current={tab === t.id ? "page" : undefined}
              className={`shrink-0 border-l-2 px-4 py-3 text-sm uppercase tracking-wider transition ${tab === t.id ? "border-gold bg-charcoal text-gold" : "border-transparent text-white/60 hover:text-white"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="lg:col-span-3">
          {tab === "entries" && <EntryGroups groups={active} empty="You have no entries in active competitions." />}
          {tab === "previous" && <EntryGroups groups={previous} empty="No previous competitions yet." />}

          {tab === "orders" && (
            <div className="space-y-4">
              {(orders ?? []).length === 0 && <p className="text-white/60">No orders yet.</p>}
              {(orders ?? []).map((o: any) => (
                <article key={o.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-xl">{o.order_number}</p>
                      <p className="text-xs text-white/50">{dateTime(o.created_at)}{o.is_test ? " · TEST MODE" : ""}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xl text-gold">{money(o.total_pence)}</p>
                      <p className="text-xs uppercase tracking-wider text-white/60">{o.status.replace("_", " ")}</p>
                    </div>
                  </div>
                  <ul className="mt-3 border-t border-white/10 pt-3 text-sm text-white/70">
                    {o.order_items.map((i: any, k: number) => (
                      <li key={k}>{i.competitions?.title} × {i.quantity} @ {money(i.unit_price_pence)}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}

          {tab === "winners" && (
            <div className="grid gap-6 md:grid-cols-2">
              {winners.length === 0 && <p className="text-white/60">No winners have been announced yet.</p>}
              {winners.map((w) => <WinnerCard key={w.id} w={w} />)}
            </div>
          )}

          {tab === "details" && <div className="card p-6 sm:p-8"><ProfileForm p={profile} /></div>}

          {tab === "settings" && (
            <div className="space-y-8">
              <div className="card p-6 sm:p-8">
                <h2 className="text-2xl font-semibold">Change password</h2>
                <div className="mt-5 max-w-md"><UpdatePasswordForm /></div>
              </div>
              <div className="card p-6 sm:p-8">
                <h2 className="text-2xl font-semibold">Refer a friend</h2>
                <p className="mt-2 text-sm text-white/60">Share your personal link. We record referrals so we can run referral promotions in line with our terms.</p>
                <p className="mt-4 break-all border border-white/10 bg-ink px-4 py-3 font-mono text-sm text-gold">{siteUrl}/?ref={profile.referral_code}</p>
              </div>
              <div className="card p-6 sm:p-8">
                <h2 className="text-2xl font-semibold">Limits, breaks & closing your account</h2>
                <p className="mt-2 text-sm text-white/60">Want a spending limit, a break, or to close your account? <Link href="/contact" className="text-gold underline">Contact us</Link> and we&apos;ll action it promptly. Marketing preferences can be changed under Personal details.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function EntryGroups({ groups, empty }: { groups: { comp: any; numbers: { n: number; ok: boolean; source: string }[] }[]; empty: string }) {
  if (groups.length === 0)
    return (
      <div className="card p-8 text-center">
        <p className="text-white/60">{empty}</p>
        <Link href="/competitions" className="btn-gold mt-6">Browse competitions</Link>
      </div>
    );
  return (
    <div className="space-y-5">
      {groups.map(({ comp, numbers }) => {
        const s = effectiveStatus({ status: comp.status, closesAt: comp.closes_at, opensAt: comp.opens_at, entriesSold: comp.entries_sold, maxEntries: comp.max_entries }) as CompetitionStatus;
        return (
          <article key={comp.id} className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link href={`/competitions/${comp.slug}`} className="font-display text-2xl uppercase hover:text-gold">{comp.title}</Link>
                <p className="text-xs text-white/50">{statusLabel[s]} · closes {dateOnly(comp.closes_at)}</p>
              </div>
              <span className="border border-gold/40 px-3 py-1 font-display text-lg text-gold">{numbers.length} entries</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {numbers.map((x) => (
                <span key={x.n} title={x.ok ? x.source.replace("_", " ") : "Not eligible"} className={`border px-2 py-1 font-mono text-xs ${x.ok ? "border-white/15 text-white/85" : "border-red-500/40 text-red-300 line-through"}`}>
                  #{x.n}
                </span>
              ))}
            </div>
            {numbers.some((x) => !x.ok) && <p className="mt-3 text-xs text-red-300">Struck-through entries are not eligible (e.g. refunded or incorrect answer).</p>}
          </article>
        );
      })}
    </div>
  );
}
