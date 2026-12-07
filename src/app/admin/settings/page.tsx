import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, Flash } from "@/components/admin/ui";
import { getSettings } from "@/lib/data";
import { REGIONS, stripeMode } from "@/lib/config";
import { dateTime } from "@/lib/format";
import { clearLegalReview, recordLegalReview, saveSettings } from "./actions";

export default async function AdminSettings({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const sp = await searchParams;
  await adminCtx("owner");
  const s = await getSettings();
  const mode = stripeMode();

  return (
    <>
      <AdminHeader title="Settings & legal controls" intro="Owner only. These switches control whether the site can take real money." />
      <Flash msg={sp.msg} error={sp.error} />
      <p className="mb-6 border border-white/10 px-4 py-3 text-sm text-white/65">
        Looking for the promotional banner at the top of the site? It&apos;s in{" "}
        <a href="/admin/marketing#banner" className="text-gold underline">Marketing → Promotional banner</a>.
      </p>

      <section className="card mb-8 border-amber-400/30 p-6">
        <h2 className="text-2xl font-semibold">1. Independent legal review</h2>
        <p className="mt-2 text-sm text-white/60">
          Before accepting real payments, a solicitor must confirm your legal structure (free-draw route or genuine skill competition), terms, and geographic coverage across England, Wales, Scotland and Northern Ireland. Record that review here. Paid entries and live payments cannot be switched on until you do.
        </p>
        {s.legalReviewConfirmedAt ? (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Badge tone="green">Recorded {dateTime(s.legalReviewConfirmedAt)}</Badge>
            <span className="text-sm text-white/70">{s.legalReviewReference}</span>
            <form action={clearLegalReview}><button className="text-xs text-red-300 underline">Clear (disables paid entries)</button></form>
          </div>
        ) : (
          <form action={recordLegalReview} className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2"><label className="label">Solicitor / firm and reference</label><input name="reference" className="input" placeholder="e.g. Smith & Co LLP, ref AB/1234, advice dated 01/02/2027" /></div>
            <div><label className="label">Type I CONFIRM</label><input name="typed" className="input" autoComplete="off" /></div>
            <div className="md:col-span-3"><button className="btn-outline">Record legal review</button></div>
          </form>
        )}
      </section>

      <form action={saveSettings} className="space-y-8">
        <section className="card p-6">
          <h2 className="text-2xl font-semibold">2. Entry model</h2>
          <div className="mt-4 space-y-3 text-sm">
            {[
              ["paid_with_free_route", "Prize draw with free entry route", "Paid online entry plus a genuinely comparable free postal route. Question is not shown."],
              ["skill_based", "Skill-based prize competition", "Entrants must answer a question requiring genuine skill or knowledge. Question is shown."],
              ["free_only", "Free entry only", "No payments taken anywhere on the site."],
            ].map(([v, t, d]) => (
              <label key={v} className="flex items-start gap-3 border border-white/10 p-4">
                <input type="radio" name="entryModel" value={v} defaultChecked={s.entryModel === v} className="mt-1 accent-[#C9A45C]" />
                <span><strong className="text-white">{t}</strong><br /><span className="text-white/55">{d}</span></span>
              </label>
            ))}
          </div>
          <div className="mt-5 max-w-sm">
            <label className="label">Incorrect answers (skill model)</label>
            <select name="wrongAnswerPolicy" defaultValue={s.wrongAnswerPolicy} className="input">
              <option value="entry_ineligible">Allow purchase; entry excluded from draw</option>
              <option value="block_purchase">Block purchase until answered correctly</option>
            </select>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-2xl font-semibold">3. Payments</h2>
          <p className="mt-1 text-sm text-white/55">Stripe key detected: <Badge tone={mode === "live" ? "red" : mode === "test" ? "amber" : "default"}>{mode}</Badge>. Test mode always works for development. Live keys are refused unless both switches below are on and a legal review is recorded.</p>
          <div className="mt-4 space-y-3 text-sm">
            <label className="flex items-center gap-3"><input type="checkbox" name="paidEntriesEnabled" defaultChecked={s.paidEntriesEnabled} className="accent-[#C9A45C]" /> Paid entries enabled</label>
            <label className="flex items-center gap-3"><input type="checkbox" name="livePaymentsApproved" defaultChecked={s.livePaymentsApproved} className="accent-[#C9A45C]" /> My payment provider has reviewed and approved this business model in writing</label>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-2xl font-semibold">4. Eligibility</h2>
          <div className="mt-4 flex flex-wrap gap-5 text-sm">
            {REGIONS.map((r) => (
              <label key={r.value} className="flex items-center gap-2"><input type="checkbox" name="allowedRegions" value={r.value} defaultChecked={s.allowedRegions.includes(r.value)} className="accent-[#C9A45C]" /> {r.label}</label>
            ))}
          </div>
          <div className="mt-4 max-w-[160px]"><label className="label">Minimum age</label><input name="minAge" type="number" min={18} defaultValue={s.minAge} className="input" /></div>
        </section>

        <section className="card p-6">
          <h2 className="text-2xl font-semibold">5. Business details</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div><label className="label">Company name</label><input name="companyName" defaultValue={s.companyName} className="input" /></div>
            <div><label className="label">Company number</label><input name="companyNumber" defaultValue={s.companyNumber} className="input" /></div>
            <div className="md:col-span-2"><label className="label">Registered address</label><input name="registeredAddress" defaultValue={s.registeredAddress} className="input" /></div>
            <div><label className="label">Contact email</label><input name="contactEmail" type="email" defaultValue={s.contactEmail} className="input" /></div>
            <div><label className="label">Contact phone</label><input name="contactPhone" defaultValue={s.contactPhone ?? ""} className="input" /></div>
            <div className="md:col-span-2"><label className="label">Free entry postal address</label><textarea name="freeEntryPostalAddress" rows={3} defaultValue={s.freeEntryPostalAddress} className="input" /></div>
          </div>
        </section>
        <button className="btn-gold">Save settings</button>
      </form>
    </>
  );
}
