import { adminCtx } from "@/lib/admin";
import { AdminHeader, Badge, Flash } from "@/components/admin/ui";
import { MediaField } from "@/components/admin/MediaField";
import { deleteTestimonial, deleteWinner, saveTestimonial, saveWinner } from "./actions";

/* eslint-disable @typescript-eslint/no-explicit-any */
function WinnerForm({ w }: { w?: any }) {
  return (
    <form action={saveWinner} className="grid gap-4 md:grid-cols-2">
      {w && <input type="hidden" name="id" value={w.id} />}
      <div><label className="label">First name</label><input name="firstName" defaultValue={w?.first_name} className="input" /></div>
      <div><label className="label">Location (town / county)</label><input name="location" defaultValue={w?.location ?? ""} className="input" /></div>
      <div><label className="label">Prize</label><input name="prizeTitle" defaultValue={w?.prize_title} className="input" /></div>
      <div><label className="label">Draw date</label><input name="drawDate" type="date" defaultValue={w?.draw_date ?? ""} className="input" /></div>
      <MediaField name="photoUrl" label="Handover photo" defaultValue={w?.photo_url} folder="winners" />
      <div><label className="label">Video testimonial URL</label><input name="videoUrl" defaultValue={w?.video_url ?? ""} placeholder="https://" className="input" /></div>
      <div className="md:col-span-2"><label className="label">Story / caption (in the winner&apos;s own words, with permission)</label><textarea name="story" rows={2} defaultValue={w?.story ?? ""} className="input" /></div>
      <div className="flex flex-wrap gap-5 text-sm md:col-span-2">
        <label className="flex items-center gap-2"><input type="checkbox" name="consent" defaultChecked={w?.consent_given} className="accent-[#C9A45C]" /> Winner has given written consent to publicity</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={w?.published} className="accent-[#C9A45C]" /> Published</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="isDemo" defaultChecked={w?.is_demo} className="accent-[#C9A45C]" /> Demo layout example (labelled on site)</label>
      </div>
      <div className="md:col-span-2"><button className="btn-gold px-5 py-2.5">{w ? "Save" : "Add winner"}</button></div>
    </form>
  );
}

export default async function AdminWinners({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const sp = await searchParams;
  const { sb } = await adminCtx("manager");
  const [{ data: winners }, { data: reviews }] = await Promise.all([
    sb.from("winners").select("*").order("created_at", { ascending: false }),
    sb.from("testimonials").select("*").order("created_at", { ascending: false }),
  ]);
  return (
    <>
      <AdminHeader title="Winners & reviews" intro="Winner records are created automatically when a draw is published. Complete them and publish once consent is recorded. Never publish invented winners or reviews." />
      <Flash msg={sp.msg} error={sp.error} />
      <div className="space-y-4">
        {(winners ?? []).map((w: any) => (
          <details key={w.id} className="card p-5">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3">
              <span className="font-display text-xl uppercase">{w.first_name}</span>
              <span className="text-white/50">{w.prize_title}</span>
              {w.published ? <Badge tone="green">published</Badge> : <Badge tone="amber">unpublished</Badge>}
              {w.consent_given ? <Badge tone="green">consent</Badge> : <Badge tone="red">no consent</Badge>}
              {w.is_demo && <Badge tone="amber">demo</Badge>}
            </summary>
            <div className="mt-5"><WinnerForm w={w} /></div>
            <form action={deleteWinner} className="mt-3"><input type="hidden" name="id" value={w.id} /><button className="text-xs text-red-300">Delete</button></form>
          </details>
        ))}
      </div>
      <details className="card mt-6 p-5">
        <summary className="cursor-pointer font-display text-lg uppercase text-gold">+ Add a winner manually</summary>
        <div className="mt-5"><WinnerForm /></div>
      </details>

      <h2 id="reviews" className="mt-14 text-3xl font-semibold">Customer reviews</h2>
      <p className="mt-1 text-sm text-white/50">Only reviews from verified customers who have consented can be published (enforced by the database).</p>
      <div className="mt-6 space-y-4">
        {(reviews ?? []).map((r: any) => (
          <details key={r.id} className="card p-5">
            <summary className="flex cursor-pointer flex-wrap items-center gap-3">
              <span className="font-medium">{r.name}</span>
              <span className="truncate text-sm text-white/50">&ldquo;{r.quote.slice(0, 60)}…&rdquo;</span>
              {r.published ? <Badge tone="green">published</Badge> : <Badge>hidden</Badge>}
            </summary>
            <ReviewForm r={r} />
            <form action={deleteTestimonial} className="mt-3"><input type="hidden" name="id" value={r.id} /><button className="text-xs text-red-300">Delete</button></form>
          </details>
        ))}
        <details className="card p-5">
          <summary className="cursor-pointer font-display text-lg uppercase text-gold">+ Add a review</summary>
          <ReviewForm />
        </details>
      </div>
    </>
  );
}

function ReviewForm({ r }: { r?: any }) {
  return (
    <form action={saveTestimonial} className="mt-5 grid gap-4 md:grid-cols-3">
      {r && <input type="hidden" name="id" value={r.id} />}
      <div><label className="label">Name</label><input name="name" defaultValue={r?.name} className="input" /></div>
      <div><label className="label">Location</label><input name="location" defaultValue={r?.location ?? ""} className="input" /></div>
      <div><label className="label">Rating (1–5)</label><input name="rating" type="number" min={1} max={5} defaultValue={r?.rating ?? 5} className="input" /></div>
      <div className="md:col-span-3"><label className="label">Review (exact words)</label><textarea name="quote" rows={2} defaultValue={r?.quote} className="input" /></div>
      <div className="flex flex-wrap gap-5 text-sm md:col-span-3">
        <label className="flex items-center gap-2"><input type="checkbox" name="verified" defaultChecked={r?.verified} className="accent-[#C9A45C]" /> Verified genuine customer</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="consent" defaultChecked={r?.consent_given} className="accent-[#C9A45C]" /> Consent to publish</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={r?.published} className="accent-[#C9A45C]" /> Published</label>
      </div>
      <div><button className="btn-gold px-5 py-2.5">Save review</button></div>
    </form>
  );
}
