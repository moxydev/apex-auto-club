import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge } from "@/components/admin/ui";
import { dateTime } from "@/lib/format";
import { markMessage } from "../marketing/actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function AdminMessages() {
  const { sb } = await adminCtx("support");
  const { data } = await sb.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  return (
    <>
      <AdminHeader title="Messages" intro="Enquiries from the contact form." />
      <div className="space-y-4">
        {(data ?? []).length === 0 && <p className="text-white/50">No messages yet.</p>}
        {(data ?? []).map((m: any) => (
          <article key={m.id} className={`card p-5 ${m.handled ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium">{m.subject} {m.handled ? <Badge>handled</Badge> : <Badge tone="amber">new</Badge>}</p>
                <p className="text-xs text-white/50">{m.name} · <a href={`mailto:${m.email}`} className="text-gold">{m.email}</a> · {dateTime(m.created_at)}</p>
              </div>
              <form action={markMessage}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="handled" value={String(m.handled)} />
                <button className="text-xs text-gold underline">{m.handled ? "Mark as new" : "Mark handled"}</button>
              </form>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm text-white/75">{m.message}</p>
          </article>
        ))}
      </div>
    </>
  );
}
