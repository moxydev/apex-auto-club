import Link from "next/link";
import { notFound } from "next/navigation";
import { adminCtx } from "@/lib/admin";
import { hasRole } from "@/lib/auth";
import { AdminHeader, Badge, Flash, Stat } from "@/components/admin/ui";
import { CompetitionForm } from "@/components/admin/CompetitionForm";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { deleteCompetition, deleteImage, moveImage, recordFreeEntry } from "../actions";
import { money, num } from "@/lib/format";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function EditCompetition({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { sb, profile } = await adminCtx("manager");
  const [{ data: c }, { data: ans }, { data: images }, { data: stats }] = await Promise.all([
    sb.from("competitions").select("*").eq("id", id).maybeSingle(),
    sb.from("competition_answers").select("correct_index").eq("competition_id", id).maybeSingle(),
    sb.from("competition_images").select("*").eq("competition_id", id).order("sort_order"),
    sb.from("order_items").select("quantity, unit_price_pence, orders!inner(status, is_test)").eq("competition_id", id).eq("orders.status", "paid"),
  ]);
  if (!c) notFound();
  const liveRev = (stats ?? []).filter((s: any) => !s.orders.is_test).reduce((n: number, s: any) => n + s.quantity * s.unit_price_pence, 0);
  const testRev = (stats ?? []).filter((s: any) => s.orders.is_test).reduce((n: number, s: any) => n + s.quantity * s.unit_price_pence, 0);

  return (
    <>
      <AdminHeader title={c.title} intro={`/competitions/${c.slug}`} />
      <Flash msg={sp.msg} error={sp.error} />
      <div className="mb-8 grid gap-4 sm:grid-cols-4">
        <Stat label="Entries sold" value={`${num(c.entries_sold)} / ${num(c.max_entries)}`} />
        <Stat label="Paid revenue (live)" value={money(liveRev)} tone="gold" />
        <Stat label="Paid revenue (test)" value={money(testRev)} />
        <div className="card flex flex-col justify-center gap-2 p-5">
          <Link href={`/api/admin/export?type=entries&competition=${c.id}`} className="text-sm text-gold underline">Export entries (CSV)</Link>
          <Link href={`/admin/draws/${c.id}`} className="text-sm text-gold underline">Winner selection record</Link>
        </div>
      </div>

      <CompetitionForm
        v={{
          id: c.id,
          title: c.title,
          slug: c.slug,
          make: c.make,
          model: c.model,
          year: c.year,
          bodyStyle: c.body_style,
          accent: c.accent || "#C9A45C",
          description: c.description,
          specs: c.specs ?? [],
          prizeValue: c.prize_value_pence / 100,
          cashAlternative: c.cash_alternative_pence != null ? c.cash_alternative_pence / 100 : null,
          entryPrice: c.entry_price_pence / 100,
          maxEntries: c.max_entries,
          maxPerPerson: c.max_entries_per_person,
          opensAt: c.opens_at,
          closesAt: c.closes_at,
          status: c.status,
          isFeatured: c.is_featured,
          isDemo: c.is_demo,
          question: c.question ?? "",
          answerOptions: c.answer_options ?? [],
          correctIndex: ans?.correct_index ?? null,
          drawMethodSummary: c.draw_method_summary ?? "",
        }}
      />

      <section className="card mt-8 p-6">
        <h2 className="text-2xl font-semibold">Vehicle photographs</h2>
        <p className="mt-1 text-sm text-white/50">The first image is used on cards and social previews. Use your own photos or ones you are licensed to use.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(images ?? []).map((img: any, i: number) => (
            <div key={img.id} className="border border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt} className="aspect-[16/10] w-full object-cover" />
              <div className="flex items-center justify-between p-2 text-xs">
                <span className="truncate text-white/50" title={img.alt}>{i === 0 ? <Badge tone="gold">cover</Badge> : img.alt}</span>
                <div className="flex gap-1">
                  {[-1, 1].map((dir) => (
                    <form key={dir} action={moveImage}>
                      <input type="hidden" name="competitionId" value={c.id} />
                      <input type="hidden" name="imageId" value={img.id} />
                      <input type="hidden" name="dir" value={dir} />
                      <button className="px-2 py-1 hover:text-gold" aria-label={dir < 0 ? "Move earlier" : "Move later"}>{dir < 0 ? "←" : "→"}</button>
                    </form>
                  ))}
                  <form action={deleteImage}>
                    <input type="hidden" name="competitionId" value={c.id} />
                    <input type="hidden" name="imageId" value={img.id} />
                    <button className="px-2 py-1 text-red-300 hover:text-red-200">Delete</button>
                  </form>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6"><ImageUploader competitionId={c.id} /></div>
      </section>

      <section className="card mt-8 p-6">
        <h2 className="text-2xl font-semibold">Record a free postal entry</h2>
        <p className="mt-1 text-sm text-white/50">Log each postal entry on the day it arrives. It receives the next entry number and is linked to the customer&apos;s account if the email matches. Limit: 1 free postal entry per person per competition — duplicates are rejected automatically.</p>
        <form action={recordFreeEntry} className="mt-5 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="competitionId" value={c.id} />
          <div><label className="label" htmlFor="fe-name">Full name</label><input id="fe-name" name="fullName" required className="input" /></div>
          <div><label className="label" htmlFor="fe-email">Email</label><input id="fe-email" name="email" type="email" required className="input" /></div>
          <div className="md:col-span-2"><label className="label" htmlFor="fe-addr">Postal address</label><textarea id="fe-addr" name="postalAddress" rows={2} required className="input" /></div>
          {c.question && (
            <div>
              <label className="label" htmlFor="fe-ans">Answer correct?</label>
              <select id="fe-ans" name="answerCorrect" className="input"><option value="yes">Yes</option><option value="no">No</option></select>
            </div>
          )}
          <div className="md:col-span-2"><button className="btn-outline">Record free entry</button></div>
        </form>
      </section>

      {hasRole(profile, "owner") && (
        <section className="mt-8 border border-red-500/30 p-6">
          <h2 className="text-xl font-semibold text-red-300">Danger zone</h2>
          <p className="mt-1 text-sm text-white/50">Only demo competitions or ones with no entries can be deleted. Otherwise set status to cancelled and refund entrants.</p>
          <form action={deleteCompetition} className="mt-4">
            <input type="hidden" name="id" value={c.id} />
            <button className="btn border border-red-500/50 text-red-300 hover:bg-red-500/10">Delete competition</button>
          </form>
        </section>
      )}
    </>
  );
}
