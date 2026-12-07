import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "./config";
import { createClient } from "./supabase/server";
import type { Profile, Role } from "./types";

export async function getSessionUser() {
  if (!isSupabaseConfigured) return null;
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export async function getProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured) return null;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile) ?? null;
}

const rank: Record<Role, number> = { customer: 0, support: 1, manager: 2, owner: 3 };

export function hasRole(profile: Profile | null, min: Role) {
  return !!profile && rank[profile.role] >= rank[min];
}

/** Use at the top of admin pages / actions. Redirects if not permitted. */
export async function requireRole(min: Role): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/account/login?next=/admin");
  if (!hasRole(profile, min)) redirect("/account?error=forbidden");
  return profile;
}
