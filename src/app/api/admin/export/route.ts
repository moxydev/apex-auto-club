import { NextResponse } from "next/server";
import { getProfile, hasRole } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/* eslint-disable @typescript-eslint/no-explicit-any */

function csv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // prevent spreadsheet formula injection
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\r\n");
}

async function fetchAll(q: (from: number, to: number) => PromiseLike<{ data: any[] | null }>) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await q(from, from + 999);
    if (!data?.length) break;
    out.push(...data);
    if (data.length < 1000) break;
  }
  return out;
}

export async function GET(req: Request) {
  const profile = await getProfile();
  if (!hasRole(profile, "support")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const url = new URL(req.url);
  const type = url.searchParams.get("type");
  const comp = url.searchParams.get("competition");
  const sb = await createClient();
  let rows: Record<string, unknown>[] = [];
  let name = "export";

  if ((type === "entries" || type === "eligible") && comp) {
    const data = await fetchAll((a, b) => {
      let q = sb.from("entries").select("entry_number, source, is_eligible, ineligible_reason, created_at, order_id, profiles:user_id(first_name, last_name, email, region)").eq("competition_id", comp).order("entry_number").range(a, b);
      if (type === "eligible") q = q.eq("is_eligible", true);
      return q;
    });
    rows =
      type === "eligible"
        ? data.map((e) => ({ entry_number: e.entry_number })) // anonymised list for adjudicators / RNG
        : data.map((e) => {
            const p = Array.isArray(e.profiles) ? e.profiles[0] : e.profiles;
            return { entry_number: e.entry_number, source: e.source, eligible: e.is_eligible, ineligible_reason: e.ineligible_reason, first_name: p?.first_name, last_name: p?.last_name, email: p?.email, region: p?.region, order_id: e.order_id, created_at: e.created_at };
          });
    name = `${type}-${comp}`;
  } else if (type === "orders") {
    const data = await fetchAll((a, b) => sb.from("orders").select("order_number, email, status, subtotal_pence, discount_pence, total_pence, discount_code, referral_code, is_test, created_at, paid_at").order("created_at", { ascending: false }).range(a, b));
    rows = data.map((o) => ({ ...o, subtotal: (o.subtotal_pence / 100).toFixed(2), discount: (o.discount_pence / 100).toFixed(2), total: (o.total_pence / 100).toFixed(2) }));
    name = "orders";
  } else if (type === "customers") {
    rows = await fetchAll((a, b) => sb.from("profiles").select("email, first_name, last_name, region, city, postcode, marketing_consent, role, created_at").order("created_at").range(a, b));
    name = "customers";
  } else if (type === "newsletter") {
    if (!hasRole(profile, "manager")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const admin = createAdminClient();
    rows = await fetchAll((a, b) => admin.from("newsletter_subscribers").select("email, source, created_at").is("unsubscribed_at", null).range(a, b));
    name = "newsletter";
  } else {
    return NextResponse.json({ error: "Unknown export type" }, { status: 400 });
  }

  await sb.from("admin_audit_log").insert({ actor_id: profile!.id, action: "export", entity: type, entity_id: comp, details: { rows: rows.length } });
  return new NextResponse(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="apex-${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
