"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminCtx, logAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/server";

export async function createDiscount(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const code = String(fd.get("code") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 32);
  const type = String(fd.get("type"));
  const value = Number(fd.get("value"));
  const max = fd.get("maxRedemptions") ? Number(fd.get("maxRedemptions")) : null;
  const expires = String(fd.get("expiresAt") || "") || null;
  if (code.length < 3) redirect("/admin/marketing?error=Code+must+be+at+least+3+letters/numbers");
  if (!(value > 0) || (type === "percent" && value > 100)) redirect("/admin/marketing?error=Invalid+discount+value");
  const { error } = await sb.from("discount_codes").insert({
    code,
    description: String(fd.get("description") || "").slice(0, 200) || null,
    percent_off: type === "percent" ? Math.round(value) : null,
    amount_off_pence: type === "amount" ? Math.round(value * 100) : null,
    max_redemptions: max,
    expires_at: expires ? new Date(expires).toISOString() : null,
  });
  if (error) redirect(`/admin/marketing?error=${encodeURIComponent(error.message.includes("duplicate") ? "Code already exists" : error.message)}`);
  await logAdmin(sb, profile.id, "discount_created", "discount", code);
  revalidatePath("/admin/marketing");
  redirect("/admin/marketing?msg=Discount+code+created");
}

export async function toggleDiscount(fd: FormData) {
  const { sb } = await adminCtx("manager");
  await sb.from("discount_codes").update({ active: fd.get("active") !== "true" }).eq("code", String(fd.get("code")));
  revalidatePath("/admin/marketing");
}

export async function savePromoBanner(fd: FormData) {
  const { profile } = await adminCtx("manager");
  // Settings are owner-only under RLS; managers may edit just these banner fields via the server.
  const sb = createAdminClient();
  const link = String(fd.get("link") || "").trim();
  const { error } = await sb
    .from("site_settings")
    .update({
      promo_banner_enabled: fd.get("enabled") === "on",
      promo_banner_text: String(fd.get("text") || "").slice(0, 200) || null,
      promo_banner_link: link.startsWith("/") || link.startsWith("https://") ? link : null,
      updated_at: new Date().toISOString(),
      updated_by: profile.id,
    })
    .eq("id", 1);
  if (error) redirect(`/admin/marketing?error=${encodeURIComponent("Could not save the banner: " + error.message)}#banner`);
  await sb.from("admin_audit_log").insert({ actor_id: profile.id, action: "promo_banner_updated", entity: "settings", entity_id: "1" });
  revalidatePath("/", "layout");
  redirect("/admin/marketing?msg=Banner+saved+—+refresh+the+homepage+to+see+it#banner");
}

export async function markMessage(fd: FormData) {
  const { sb } = await adminCtx("support");
  await sb.from("contact_messages").update({ handled: fd.get("handled") !== "true" }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/messages");
}
