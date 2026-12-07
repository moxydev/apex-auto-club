"use server";

import { revalidatePath } from "next/cache";
import { adminCtx, logAdmin } from "@/lib/admin";

export async function setRole(fd: FormData) {
  const { sb, profile } = await adminCtx("owner");
  const id = String(fd.get("id"));
  const role = String(fd.get("role"));
  if (!["customer", "support", "manager", "owner"].includes(role)) return;
  if (id === profile.id && role !== "owner") return; // don't lock yourself out
  await sb.from("profiles").update({ role }).eq("id", id);
  await logAdmin(sb, profile.id, "role_changed", "profile", id, { role });
  revalidatePath("/admin/customers");
}

export async function toggleBlock(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("id"));
  const blocked = fd.get("blocked") === "true";
  if (id === profile.id) return;
  await sb.from("profiles").update({ is_blocked: !blocked }).eq("id", id);
  await logAdmin(sb, profile.id, blocked ? "customer_unblocked" : "customer_blocked", "profile", id);
  revalidatePath("/admin/customers");
}
