import Link from "next/link";
import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, statusTone } from "@/components/admin/ui";
import { dateTime, num } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminDraws() {
  const { sb } = await adminCtx("support");
  const nowIso = new Date().toISOString();
  const { data } = await sb
    .from("competitions")
    .select("id, title, status, closes_at, entries_sold, max_entries, is_demo, draws(status, winning_entry_number)")
    .or(`closes_at.lte.${nowIso},status.in.(sold_out,closed,drawn)`)
    .order("closes_at", { ascending: false });
  return (
    <>
      <AdminHeader
        title="Winner selection"
        intro="A step-by-step, audited record of each draw. This system does not pick winners automatically: you carry out the approved selection method, then record the result here. Every action is written to an append-only log."
      />
      <div className="card overflow-x-auto">
        <table className="table-apex">
          <thead><tr><th>Competition</th><th>Closed</th><th>Entries</th><th>Draw stage</th><th></th></tr></thead>
          <tbody>
            {(data ?? []).length === 0 && <tr><td colSpan={5} className="text-white/50">No competitions have closed yet.</td></tr>}
            {(data ?? []).map((c: any) => {
              const d = Array.isArray(c.draws) ? c.draws[0] : c.draws;
              return (
                <tr key={c.id}>
                  <td>{c.title} {c.is_demo && <Badge tone="amber">demo</Badge>}</td>
                  <td className="text-white/60">{dateTime(c.closes_at)}</td>
                  <td>{num(c.entries_sold)}</td>
                  <td><Badge tone={statusTone(d?.status ?? "pending")}>{(d?.status ?? "not started").replace(/_/g, " ")}</Badge></td>
                  <td className="text-right"><Link href={`/admin/draws/${c.id}`} className="text-gold underline">Open</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
