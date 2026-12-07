"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminCtx, logAdmin } from "@/lib/admin";
import { competitionSchema, fieldErrors } from "@/lib/validation";

export type CompState = { ok?: boolean; message?: string; errors?: Record<string, string> };

function parseJson<T>(v: FormDataEntryValue | null, fallback: T): T {
  try {
    return v ? (JSON.parse(String(v)) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveCompetition(_: CompState, fd: FormData): Promise<CompState> {
  const { sb, profile } = await adminCtx("manager");
  const id = (fd.get("id") as string) || null;
  const parsed = competitionSchema.safeParse({
    title: fd.get("title"),
    slug: fd.get("slug"),
    make: fd.get("make"),
    model: fd.get("model"),
    year: fd.get("year"),
    bodyStyle: fd.get("bodyStyle"),
    accent: fd.get("accent"),
    description: fd.get("description") ?? "",
    specs: parseJson(fd.get("specs"), []),
    prizeValue: fd.get("prizeValue"),
    cashAlternative: fd.get("cashAlternative") || null,
    entryPrice: fd.get("entryPrice"),
    maxEntries: fd.get("maxEntries"),
    maxPerPerson: fd.get("maxPerPerson"),
    opensAt: fd.get("opensAtIso"),
    closesAt: fd.get("closesAtIso"),
    status: fd.get("status"),
    isFeatured: fd.get("isFeatured") === "on",
    isDemo: fd.get("isDemo") === "on",
    question: fd.get("question") ?? "",
    answerOptions: parseJson(fd.get("answerOptions"), []),
    correctIndex: fd.get("correctIndex") === "" || fd.get("correctIndex") == null ? null : fd.get("correctIndex"),
    drawMethodSummary: fd.get("drawMethodSummary") ?? "",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const row = {
    title: d.title,
    slug: d.slug,
    make: d.make,
    model: d.model,
    year: d.year,
    body_style: d.bodyStyle,
    accent: d.accent,
    description: d.description,
    specs: d.specs,
    prize_value_pence: Math.round(d.prizeValue * 100),
    cash_alternative_pence: d.cashAlternative ? Math.round(d.cashAlternative * 100) : null,
    entry_price_pence: Math.round(d.entryPrice * 100),
    max_entries: d.maxEntries,
    max_entries_per_person: d.maxPerPerson,
    opens_at: new Date(d.opensAt).toISOString(),
    closes_at: new Date(d.closesAt).toISOString(),
    status: d.status,
    is_featured: d.isFeatured,
    is_demo: d.isDemo,
    question: d.question || null,
    answer_options: d.question ? d.answerOptions : null,
    draw_method_summary: d.drawMethodSummary || null,
    updated_at: new Date().toISOString(),
  };

  let compId = id;
  if (id) {
    const { data: existing } = await sb.from("competitions").select("entries_sold").eq("id", id).single();
    if (existing && d.maxEntries < existing.entries_sold) return { errors: { maxEntries: `Cannot be below entries already sold (${existing.entries_sold}).` } };
    const { error } = await sb.from("competitions").update(row).eq("id", id);
    if (error) return { errors: { form: error.message.includes("duplicate") ? "That URL slug is already used." : error.message } };
  } else {
    const { data, error } = await sb.from("competitions").insert(row).select("id").single();
    if (error) return { errors: { form: error.message.includes("duplicate") ? "That URL slug is already used." : error.message } };
    compId = data.id;
  }
  if (d.question && d.correctIndex != null) {
    await sb.from("competition_answers").upsert({ competition_id: compId, correct_index: d.correctIndex });
  } else {
    await sb.from("competition_answers").delete().eq("competition_id", compId);
  }
  await logAdmin(sb, profile.id, id ? "competition_updated" : "competition_created", "competition", compId, { title: d.title, status: d.status });
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/competitions/${compId}?msg=Competition+created`);
  return { ok: true, message: "Saved." };
}

export async function addImage(competitionId: string, url: string, alt: string) {
  const { sb, profile } = await adminCtx("manager");
  const { count } = await sb.from("competition_images").select("id", { count: "exact", head: true }).eq("competition_id", competitionId);
  const { error } = await sb.from("competition_images").insert({ competition_id: competitionId, url, alt: alt.slice(0, 200), sort_order: count ?? 0 });
  if (error) return { error: error.message };
  await logAdmin(sb, profile.id, "image_added", "competition", competitionId, { url });
  revalidatePath(`/admin/competitions/${competitionId}`);
  return { ok: true };
}

export async function deleteImage(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("imageId"));
  const comp = String(fd.get("competitionId"));
  await sb.from("competition_images").delete().eq("id", id);
  await logAdmin(sb, profile.id, "image_deleted", "competition", comp, { imageId: id });
  revalidatePath(`/admin/competitions/${comp}`);
}

export async function moveImage(fd: FormData) {
  const { sb } = await adminCtx("manager");
  const comp = String(fd.get("competitionId"));
  const id = String(fd.get("imageId"));
  const dir = Number(fd.get("dir"));
  const { data: imgs } = await sb.from("competition_images").select("id, sort_order").eq("competition_id", comp).order("sort_order");
  if (!imgs) return;
  const i = imgs.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= imgs.length) return;
  [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
  await Promise.all(imgs.map((x, k) => sb.from("competition_images").update({ sort_order: k }).eq("id", x.id)));
  revalidatePath(`/admin/competitions/${comp}`);
}

export async function recordFreeEntry(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const comp = String(fd.get("competitionId"));
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const answer = fd.get("answerCorrect");
  const { data: user } = await sb.from("profiles").select("id").eq("email", email).maybeSingle();
  const { data, error } = await sb.rpc("record_free_entry", {
    p_competition_id: comp,
    p_full_name: String(fd.get("fullName") || "").slice(0, 120),
    p_email: email,
    p_postal_address: String(fd.get("postalAddress") || "").slice(0, 500),
    p_answer_correct: answer === "" || answer == null ? null : answer === "yes",
    p_user_id: user?.id ?? null,
  });
  if (error) redirect(`/admin/competitions/${comp}?error=${encodeURIComponent(error.message)}`);
  await logAdmin(sb, profile.id, "free_entry_recorded", "competition", comp, { email, entryId: data });
  revalidatePath(`/admin/competitions/${comp}`);
  redirect(`/admin/competitions/${comp}?msg=Free+entry+recorded${user ? "" : "+(no+matching+account+—+entry+not+linked+to+a+customer)"}`);
}

export async function deleteCompetition(fd: FormData) {
  const { sb, profile } = await adminCtx("owner");
  const id = String(fd.get("id"));
  const { count } = await sb.from("entries").select("id", { count: "exact", head: true }).eq("competition_id", id);
  const { data: comp } = await sb.from("competitions").select("is_demo").eq("id", id).single();
  if ((count ?? 0) > 0 && !comp?.is_demo) redirect(`/admin/competitions/${id}?error=Competitions+with+entries+cannot+be+deleted.+Cancel+it+instead.`);
  await sb.from("competition_answers").delete().eq("competition_id", id);
  const { error } = await sb.from("competitions").delete().eq("id", id);
  if (error) redirect(`/admin/competitions/${id}?error=${encodeURIComponent(error.message)}`);
  await logAdmin(sb, profile.id, "competition_deleted", "competition", id);
  revalidatePath("/", "layout");
  redirect("/admin/competitions?msg=Deleted");
}
