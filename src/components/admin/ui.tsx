import Link from "next/link";

export function AdminHeader({ title, intro, action }: { title: string; intro?: string; action?: { href: string; label: string } }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-4xl font-bold">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-sm text-white/55">{intro}</p>}
      </div>
      {action && <Link href={action.href} className="btn-gold px-5 py-3">{action.label}</Link>}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "gold" | "warn" }) {
  return (
    <div className="card p-5">
      <div className="text-[10px] uppercase tracking-widest text-white/45">{label}</div>
      <div className={`mt-1 font-display text-3xl font-semibold ${tone === "gold" ? "text-gold" : tone === "warn" ? "text-amber-300" : ""}`}>{value}</div>
      {sub && <div className="mt-1 text-xs text-white/40">{sub}</div>}
    </div>
  );
}

export function Badge({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "green" | "amber" | "red" | "gold" }) {
  const t = {
    default: "border-white/20 text-white/70",
    green: "border-emerald-400/40 text-emerald-300",
    amber: "border-amber-400/40 text-amber-300",
    red: "border-red-400/40 text-red-300",
    gold: "border-gold/50 text-gold",
  }[tone];
  return <span className={`inline-block border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest ${t}`}>{children}</span>;
}

export function Flash({ msg, error }: { msg?: string; error?: string }) {
  if (error) return <p className="mb-6 border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{error}</p>;
  if (msg) return <p className="mb-6 border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300" role="status">{msg}</p>;
  return null;
}

export const statusTone = (s: string): "default" | "green" | "amber" | "red" | "gold" =>
  ({ live: "green", paid: "green", published: "green", sold_out: "gold", drawn: "gold", pending: "amber", scheduled: "amber", draft: "default", needs_attention: "red", failed: "red", cancelled: "red", refunded: "red", partially_refunded: "amber" } as Record<string, "default" | "green" | "amber" | "red" | "gold">)[s] ?? "default";
