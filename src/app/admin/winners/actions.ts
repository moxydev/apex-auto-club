"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminCtx, logAdmin } from "@/lib/admin";

const s = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
const httpsOrNull = (v: string | null) => (v && /^https:\/\//.test(v) ? v : null);

export async function saveWinner(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = s(fd, "id");
  const consent = fd.get("consent") === "on";
  const published = fd.get("published") === "on";
  const isDemo = fd.get("isDemo") === "on";
  if (published && !consent && !isDemo) redirect(`/admin/winners?error=${encodeURIComponent("A winner can only be published once their consent is recorded.")}`);
  const row = {
    first_name: s(fd, "firstName", 60) ?? "Winner",
    location: s(fd, "location", 80),
    prize_title: s(fd, "prizeTitle", 160) ?? "Prize",
    draw_date: s(fd, "drawDate", 10),
    consent_given: consent,
    photo_url: httpsOrNull(s(fd, "photoUrl")),
    video_url: httpsOrNull(s(fd, "videoUrl")),
    story: s(fd, "story", 2000),
    published,
    is_demo: isDemo,
  };
  if (id) {
    const { data: prev } = await sb.from("winners").select("consent_given").eq("id", id).single();
    const { error } = await sb.from("winners").update({ ...row, ...(consent && !prev?.consent_given ? { consent_recorded_at: new Date().toISOString() } : {}) }).eq("id", id);
    if (error) redirect(`/admin/winners?error=${encodeURIComponent(error.message)}`);
  } else {
    const { error } = await sb.from("winners").insert({ ...row, consent_recorded_at: consent ? new Date().toISOString() : null });
    if (error) redirect(`/admin/winners?error=${encodeURIComponent(error.message)}`);
  }
  await logAdmin(sb, profile.id, id ? "winner_updated" : "winner_created", "winner", id, { published, consent });
  revalidatePath("/", "layout");
  redirect("/admin/winners?msg=Winner+saved");
}

export async function deleteWinner(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("id"));
  await sb.from("winners").delete().eq("id", id);
  await logAdmin(sb, profile.id, "winner_deleted", "winner", id);
  revalidatePath("/", "layout");
  redirect("/admin/winners?msg=Deleted");
}

export async function saveTestimonial(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = s(fd, "id");
  const verified = fd.get("verified") === "on";
  const consent = fd.get("consent") === "on";
  const published = fd.get("published") === "on";
  if (published && !(verified && consent)) redirect(`/admin/winners?error=${encodeURIComponent("Reviews can only be published when verified as a genuine customer AND consent is recorded.")}`);
  const rating = Number(fd.get("rating"));
  const row = {
    name: s(fd, "name", 60) ?? "Customer",
    location: s(fd, "location", 80),
    quote: s(fd, "quote", 1000) ?? "",
    rating: rating >= 1 && rating <= 5 ? rating : null,
    verified,
    consent_given: consent,
    published,
  };
  const { error } = id ? await sb.from("testimonials").update(row).eq("id", id) : await sb.from("testimonials").insert(row);
  if (error) redirect(`/admin/winners?error=${encodeURIComponent(error.message)}`);
  await logAdmin(sb, profile.id, "testimonial_saved", "testimonial", id, { published });
  revalidatePath("/", "layout");
  redirect("/admin/winners?msg=Review+saved#reviews");
}

export async function deleteTestimonial(fd: FormData) {
  const { sb } = await adminCtx("manager");
  await sb.from("testimonials").delete().eq("id", String(fd.get("id")));
  revalidatePath("/", "layout");
  redirect("/admin/winners?msg=Deleted#reviews");
}
