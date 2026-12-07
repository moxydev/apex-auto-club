import Link from "next/link";
import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, Flash, statusTone } from "@/components/admin/ui";
import { dateTime, money, num } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminCompetitions({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const sp = await searchParams;
  const { sb } = await adminCtx("support");
  const { data } = await sb.from("competitions").select("id, title, slug, status, entries_sold, max_entries, entry_price_pence, closes_at, is_demo, is_featured").order("created_at", { ascending: false });
  return (
    <>
      <AdminHeader title="Competitions" intro="Create, edit and monitor competitions." action={{ href: "/admin/competitions/new", label: "New competition" }} />
      <Flash msg={sp.msg} />
      <div className="card overflow-x-auto">
        <table className="table-apex">
          <thead><tr><th>Title</th><th>Status</th><th>Entries</th><th>Price</th><th>Revenue (gross)</th><th>Closes</th><th></th></tr></thead>
          <tbody>
            {(data ?? []).map((c: any) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/admin/competitions/${c.id}`} className="font-medium hover:text-gold">{c.title}</Link>
                  <div className="mt-1 flex gap-1">{c.is_demo && <Badge tone="amber">demo</Badge>}{c.is_featured && <Badge tone="gold">featured</Badge>}</div>
                </td>
                <td><Badge tone={statusTone(c.status)}>{c.status.replace("_", " ")}</Badge></td>
                <td>{num(c.entries_sold)} / {num(c.max_entries)}</td>
                <td>{money(c.entry_price_pence)}</td>
                <td className="text-white/60">{money(c.entries_sold * c.entry_price_pence)}<div className="text-[10px] text-white/35">est. — see Orders</div></td>
                <td className="text-white/60">{dateTime(c.closes_at)}</td>
                <td className="whitespace-nowrap text-right">
                  <Link href={`/competitions/${c.slug}`} className="mr-3 text-xs text-white/50 hover:text-gold">View</Link>
                  <Link href={`/api/admin/export?type=entries&competition=${c.id}`} className="text-xs text-white/50 hover:text-gold">CSV</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
