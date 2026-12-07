import Link from "next/link";
import { notFound } from "next/navigation";
import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, Flash } from "@/components/admin/ui";
import { LocalDateTime } from "@/components/admin/LocalDateTime";
import { dateTime, num } from "@/lib/format";
import { addNote, confirmClosure, publishResult, recordMethod, recordWinner, verifyEligibility } from "../actions";

const STEPS = [
  { key: "closure_confirmed", title: "1. Confirm closure" },
  { key: "eligibility_verified", title: "2. Verify eligibility" },
  { key: "method_recorded", title: "3. Record selection method" },
  { key: "winner_recorded", title: "4. Record winning entry" },
  { key: "published", title: "5. Publish result" },
];
const ORDER = ["pending", ...STEPS.map((s) => s.key)];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function DrawPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb } = await adminCtx("support");
  const { data: comp } = await sb.from("competitions").select("*").eq("id", id).maybeSingle();
  if (!comp) notFound();
  const { data: draw } = await sb.from("draws").select("*").eq("competition_id", id).maybeSingle();
  const { data: log } = draw ? await sb.from("draw_audit_log").select("*").eq("draw_id", draw.id).order("created_at") : { data: [] as any[] };
  const [{ count: total }, { count: eligible }, { data: ineligible }] = await Promise.all([
    sb.from("entries").select("id", { count: "exact", head: true }).eq("competition_id", id),
    sb.from("entries").select("id", { count: "exact", head: true }).eq("competition_id", id).eq("is_eligible", true),
    sb.from("entries").select("ineligible_reason").eq("competition_id", id).eq("is_eligible", false).limit(5000),
  ]);
  const reasons = new Map<string, number>();
  for (const r of (ineligible ?? []) as any[]) reasons.set(r.ineligible_reason ?? "Unspecified", (reasons.get(r.ineligible_reason ?? "Unspecified") ?? 0) + 1);
  const { data: winnerEntry } = draw?.winning_entry_id
    ? await sb.from("entries").select("entry_number, source, profiles:user_id(first_name, last_name, email, date_of_birth, region, phone)").eq("id", draw.winning_entry_id).maybeSingle()
    : { data: null };

  const stage = ORDER.indexOf(draw?.status ?? "pending");
  const hidden = <input type="hidden" name="competitionId" value={id} />;
  const closed = new Date(comp.closes_at) <= new Date() || comp.entries_sold >= comp.max_entries;
  const wp: any = winnerEntry ? (Array.isArray((winnerEntry as any).profiles) ? (winnerEntry as any).profiles[0] : (winnerEntry as any).profiles) : null;

  return (
    <>
      <AdminHeader title={`Draw: ${comp.title}`} intro={`Closes ${dateTime(comp.closes_at)} · ${num(comp.entries_sold)} / ${num(comp.max_entries)} entries`} />
      <Flash msg={sp.msg} error={sp.error} />
      <div className="mb-6 border border-gold/30 bg-gold/5 p-4 text-sm text-white/75">
        This page records a selection process that you carry out using the method approved in your legal review (for example an independent adjudicator or certified random number generator). It never chooses a winner itself.
      </div>

      <ol className="mb-8 grid gap-2 sm:grid-cols-5">
        {STEPS.map((s, i) => (
          <li key={s.key} className={`border px-3 py-2 text-xs uppercase tracking-wider ${stage > i ? "border-emerald-400/40 text-emerald-300" : stage === i ? "border-gold text-gold" : "border-white/10 text-white/40"}`}>
            {stage > i ? "✓ " : ""}{s.title}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {stage === 0 && (
            <section className="card p-6">
              <h2 className="text-2xl font-semibold">Confirm closure</h2>
              <p className="mt-2 text-sm text-white/60">Locks the competition (status → closed) and records the final entry count.</p>
              {!closed && <p className="mt-3 text-sm text-amber-300">Not yet closed — available after {dateTime(comp.closes_at)} or when sold out.</p>}
              {comp.is_demo && <p className="mt-3 text-sm text-amber-300">Demonstration competitions cannot be drawn.</p>}
              <form action={confirmClosure} className="mt-4">{hidden}<button className="btn-gold" disabled={!closed || comp.is_demo}>Confirm closure</button></form>
            </section>
          )}

          {stage === 1 && (
            <section className="card p-6">
              <h2 className="text-2xl font-semibold">Verify eligibility</h2>
              <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
                <div><dt className="text-white/45">Total entries</dt><dd className="font-display text-2xl">{num(total ?? 0)}</dd></div>
                <div><dt className="text-white/45">Eligible</dt><dd className="font-display text-2xl text-emerald-300">{num(eligible ?? 0)}</dd></div>
                <div><dt className="text-white/45">Excluded</dt><dd className="font-display text-2xl text-red-300">{num((total ?? 0) - (eligible ?? 0))}</dd></div>
              </dl>
              {reasons.size > 0 && <ul className="mt-3 text-xs text-white/55">{Array.from(reasons).map(([r, n]) => <li key={r}>{r}: {n}</li>)}</ul>}
              <p className="mt-4 text-sm"><Link href={`/api/admin/export?type=eligible&competition=${id}`} className="text-gold underline">Download eligible entry list (CSV)</Link> — give this to your adjudicator / RNG process.</p>
              <form action={verifyEligibility} className="mt-4 space-y-3">
                {hidden}
                <textarea name="notes" rows={3} placeholder="Checks performed (e.g. refunds excluded, duplicate accounts reviewed, free entries reconciled)" className="input" />
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirm" className="mt-1 accent-[#C9A45C]" /> I confirm the eligible list is complete and ineligible entries have been excluded according to the terms.</label>
                <button className="btn-gold">Record eligibility check</button>
              </form>
            </section>
          )}

          {stage === 2 && (
            <section className="card p-6">
              <h2 className="text-2xl font-semibold">Record the approved selection method</h2>
              <form action={recordMethod} className="mt-4 grid gap-4 md:grid-cols-2">
                {hidden}
                <div>
                  <label className="label" htmlFor="m-method">Method</label>
                  <select id="m-method" name="method" className="input">
                    <option>Independent adjudicator</option>
                    <option>Certified random number generator</option>
                    <option>Live-streamed random selection</option>
                    <option>Judged skill-based assessment</option>
                    <option>Other (described below)</option>
                  </select>
                </div>
                <div><label className="label" htmlFor="m-obs">Independent observer / adjudicator</label><input id="m-obs" name="observer" className="input" /></div>
                <div className="md:col-span-2"><label className="label" htmlFor="m-det">Method details (published)</label><textarea id="m-det" name="methodDetails" rows={3} className="input" placeholder="Tool or service used, range of numbers, how it was witnessed…" /></div>
                <LocalDateTime name="scheduledIso" label="Scheduled draw time" />
                <div><label className="label" htmlFor="m-ls">Live stream URL (optional)</label><input id="m-ls" name="liveStreamUrl" className="input" placeholder="https://" /></div>
                <div className="md:col-span-2"><button className="btn-gold">Record method</button></div>
              </form>
            </section>
          )}

          {stage === 3 && (
            <section className="card p-6">
              <h2 className="text-2xl font-semibold">Record the winning entry</h2>
              <p className="mt-2 text-sm text-white/60">Method: <strong className="text-white">{draw.method}</strong>. Enter the entry number produced by that process. Eligible range: entries in this competition only.</p>
              <form action={recordWinner} className="mt-4 grid gap-4 md:grid-cols-2">
                {hidden}
                <div><label className="label" htmlFor="w-n">Winning entry number</label><input id="w-n" name="entryNumber" type="number" min={1} className="input font-display text-2xl" /></div>
                <LocalDateTime name="drawnAtIso" label="Date & time of draw" defaultNow />
                <div className="md:col-span-2"><label className="label" htmlFor="w-ev">Evidence URL (recording, certificate) — optional</label><input id="w-ev" name="evidenceUrl" className="input" placeholder="https://" /></div>
                <div className="md:col-span-2"><button className="btn-gold">Record winning entry</button></div>
              </form>
            </section>
          )}

          {stage === 4 && (
            <section className="card p-6">
              <h2 className="text-2xl font-semibold">Verify winner & publish</h2>
              <div className="mt-4 border border-white/10 p-4 text-sm">
                <p className="eyebrow">Internal — do not publish without consent</p>
                <p className="mt-2 font-display text-3xl text-gold">Entry #{draw.winning_entry_number}</p>
                {wp ? (
                  <p className="mt-2 text-white/75">{wp.first_name} {wp.last_name} · {wp.email} · {wp.phone ?? "no phone"} · {wp.region} · DOB {wp.date_of_birth}</p>
                ) : (
                  <p className="mt-2 text-white/60">Free postal entry not linked to an account — see Free entries records / CSV export.</p>
                )}
              </div>
              <form action={publishResult} className="mt-4 space-y-3">
                {hidden}
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirm" className="mt-1 accent-[#C9A45C]" /> The winner has been contacted and their identity, age and eligibility verified according to the terms.</label>
                <button className="btn-gold">Publish result</button>
              </form>
            </section>
          )}

          {stage === 5 && (
            <section className="card p-6">
              <h2 className="text-2xl font-semibold">Published</h2>
              <p className="mt-2 text-white/65">Winning entry #{draw.winning_entry_number}, published {dateTime(draw.published_at)}. The record and audit trail are visible on the public winners page.</p>
              <Link href="/admin/winners" className="btn-outline mt-4">Complete winner announcement</Link>
            </section>
          )}

          {draw && (
            <section className="card p-6">
              <h2 className="text-xl font-semibold">Add a note to the audit log</h2>
              <form action={addNote} className="mt-3 flex gap-3">{hidden}<input name="note" className="input flex-1" placeholder="e.g. Winner unreachable — redraw per clause 6.3" /><button className="btn-outline">Add</button></form>
            </section>
          )}
        </div>

        <aside className="card h-fit p-6">
          <h2 className="text-xl font-semibold">Audit log</h2>
          <p className="mt-1 text-xs text-white/40">Append-only. Cannot be edited or deleted.</p>
          <ol className="mt-4 space-y-3 text-xs">
            {(log ?? []).length === 0 && <li className="text-white/50">No entries yet.</li>}
            {(log ?? []).map((l: any) => (
              <li key={l.id} className="border-l border-gold/40 pl-3">
                <div className="text-white/40">{dateTime(l.created_at)}</div>
                <div className="font-medium text-white/85">{l.action.replace(/_/g, " ")}</div>
                <div className="text-white/45">{l.actor_email}</div>
                {Object.keys(l.details ?? {}).length > 0 && <pre className="mt-1 whitespace-pre-wrap break-all text-[10px] text-white/40">{JSON.stringify(l.details, null, 1)}</pre>}
              </li>
            ))}
          </ol>
          {draw && <div className="mt-4"><Badge tone="gold">{draw.status.replace(/_/g, " ")}</Badge></div>}
        </aside>
      </div>
    </>
  );
}
