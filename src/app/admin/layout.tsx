import type { Metadata } from "next";
import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/config";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/competitions", label: "Competitions" },
  { href: "/admin/orders", label: "Orders & refunds" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/draws", label: "Winner selection" },
  { href: "/admin/winners", label: "Winners & reviews" },
  { href: "/admin/marketing", label: "Marketing" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/settings", label: "Settings & legal" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) {
    return (
      <section className="container-x py-24">
        <h1 className="text-5xl font-bold">Admin dashboard</h1>
        <p className="mt-4 max-w-xl text-white/60">The admin dashboard needs a database. Add your Supabase keys to <code>.env.local</code>, run the migration, then promote your account to <code>owner</code> (see README → “Create your admin account”).</p>
      </section>
    );
  }
  const profile = await requireRole("support");
  return (
    <div className="container-x grid gap-8 py-10 lg:grid-cols-[220px_1fr]">
      <aside>
        <p className="eyebrow">Admin</p>
        <p className="mt-1 text-xs text-white/40">{profile.email} · {profile.role}</p>
        <nav className="mt-6 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 border-l-2 border-transparent px-3 py-2 text-sm text-white/70 hover:border-gold hover:text-white">
              {n.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
