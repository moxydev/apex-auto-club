"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminCtx, logAdmin } from "@/lib/admin";

const REGIONS = ["england", "wales", "scotland", "northern_ireland", "other"];
const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? "").trim().slice(0, max);

export async function saveSettings(fd: FormData) {
  const { sb, profile } = await adminCtx("owner");
  const entryModel = str(fd, "entryModel");
  if (!["paid_with_free_route", "skill_based", "free_only"].includes(entryModel)) redirect("/admin/settings?error=Invalid+entry+model");
  const wrong = str(fd, "wrongAnswerPolicy");
  const regions = fd.getAll("allowedRegions").map(String).filter((r) => REGIONS.includes(r));
  const minAge = Math.max(18, Number(fd.get("minAge")) || 18);

  const { data: current } = await sb.from("site_settings").select("*").eq("id", 1).single();
  const paidEnabled = fd.get("paidEntriesEnabled") === "on";
  const liveApproved = fd.get("livePaymentsApproved") === "on";

  if ((paidEnabled || liveApproved) && !current?.legal_review_confirmed_at) {
    redirect("/admin/settings?error=Record+the+independent+legal+review+before+enabling+paid+entries+or+live+payments.");
  }

  const { error } = await sb
    .from("site_settings")
    .update({
      entry_model: entryModel,
      wrong_answer_policy: wrong === "block_purchase" ? "block_purchase" : "entry_ineligible",
      allowed_regions: regions.length ? regions : ["england"],
      min_age: minAge,
      paid_entries_enabled: paidEnabled,
      live_payments_approved: liveApproved,
      company_name: str(fd, "companyName"),
      company_number: str(fd, "companyNumber", 40),
      registered_address: str(fd, "registeredAddress"),
      contact_email: str(fd, "contactEmail", 120),
      contact_phone: str(fd, "contactPhone", 40) || null,
      free_entry_postal_address: str(fd, "freeEntryPostalAddress", 500),
      updated_at: new Date().toISOString(),
      updated_by: profile.id,
    })
    .eq("id", 1);
  if (error) redirect(`/admin/settings?error=${encodeURIComponent(error.message)}`);
  await logAdmin(sb, profile.id, "settings_updated", "settings", "1", { entryModel, paidEnabled, liveApproved, regions });
  revalidatePath("/", "layout");
  redirect("/admin/settings?msg=Settings+saved");
}

export async function recordLegalReview(fd: FormData) {
  const { sb, profile } = await adminCtx("owner");
  const reference = str(fd, "reference", 300);
  const typed = str(fd, "typed", 100);
  if (!reference) redirect("/admin/settings?error=Enter+the+solicitor/firm+and+reference.");
  if (typed !== "I CONFIRM") redirect("/admin/settings?error=Type+I+CONFIRM+to+record+the+legal+review.");
  await sb.from("site_settings").update({ legal_review_confirmed_at: new Date().toISOString(), legal_review_reference: reference, updated_by: profile.id }).eq("id", 1);
  await logAdmin(sb, profile.id, "legal_review_recorded", "settings", "1", { reference });
  revalidatePath("/admin", "layout");
  redirect("/admin/settings?msg=Legal+review+recorded");
}

export async function clearLegalReview() {
  const { sb, profile } = await adminCtx("owner");
  await sb.from("site_settings").update({ legal_review_confirmed_at: null, legal_review_reference: null, paid_entries_enabled: false, live_payments_approved: false }).eq("id", 1);
  await logAdmin(sb, profile.id, "legal_review_cleared", "settings", "1");
  revalidatePath("/", "layout");
  redirect("/admin/settings?msg=Legal+review+cleared+and+paid+entries+disabled");
}
