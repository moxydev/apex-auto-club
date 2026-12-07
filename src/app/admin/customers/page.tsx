import Link from "next/link";
import { adminCtx } from "@/lib/admin";
import { hasRole } from "@/lib/auth";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { ageFrom, dateOnly } from "@/lib/format";
import { setRole, toggleBlock } from "./actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const { sb, profile } = await adminCtx("support");
  let q = sb.from("profiles").select("*").order("created_at", { ascending: false }).limit(200);
  if (sp.q) {
    const t = sp.q.replace(/[%,()]/g, "");
    q = q.or(`email.ilike.%${t}%,first_name.ilike.%${t}%,last_name.ilike.%${t}%,postcode.ilike.%${t}%`);
  }
  const { data } = await q;
  const isOwner = hasRole(profile, "owner");
  const canManage = hasRole(profile, "manager");

  return (
    <>
      <AdminHeader title="Customers" intro="Search customers, manage staff roles and block accounts. Role changes are owner-only." />
      <form className="mb-6 flex gap-3">
        <input name="q" defaultValue={sp.q} placeholder="Name, email or postcode" className="input w-72" />
        <button className="btn-outline px-5 py-2.5">Search</button>
        <Link href="/api/admin/export?type=customers" className="btn-ghost px-3">Export CSV</Link>
      </form>
      <div className="card overflow-x-auto">
        <table className="table-apex">
          <thead><tr><th>Customer</th><th>Region</th><th>Age</th><th>Marketing</th><th>Joined</th><th>Role</th><th></th></tr></thead>
          <tbody>
            {(data ?? []).map((p: any) => (
              <tr key={p.id}>
                <td>
                  <div className="font-medium">{[p.first_name, p.last_name].filter(Boolean).join(" ") || "—"}</div>
                  <Link href={`/admin/orders?q=${encodeURIComponent(p.email)}`} className="text-xs text-white/50 hover:text-gold">{p.email}</Link>
                  {p.is_blocked && <div><Badge tone="red">blocked</Badge></div>}
                </td>
                <td>{p.region?.replace("_", " ") ?? "—"}</td>
                <td>{p.date_of_birth ? ageFrom(p.date_of_birth) : "—"}</td>
                <td>{p.marketing_consent ? <Badge tone="green">opted in</Badge> : <span className="text-white/40">no</span>}</td>
                <td className="text-white/60">{dateOnly(p.created_at)}</td>
                <td>
                  {isOwner ? (
                    <form action={setRole} className="flex gap-1">
                      <input type="hidden" name="id" value={p.id} />
                      <select name="role" defaultValue={p.role} className="input w-auto py-1 text-xs" aria-label="Role">
                        {["customer", "support", "manager", "owner"].map((r) => <option key={r}>{r}</option>)}
                      </select>
                      <button className="text-xs text-gold">Set</button>
                    </form>
                  ) : (
                    <Badge tone={p.role === "customer" ? "default" : "gold"}>{p.role}</Badge>
                  )}
                </td>
                <td>
                  {canManage && p.id !== profile.id && (
                    <form action={toggleBlock}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="blocked" value={String(p.is_blocked)} />
                      <button className="text-xs text-white/50 hover:text-red-300">{p.is_blocked ? "Unblock" : "Block"}</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
