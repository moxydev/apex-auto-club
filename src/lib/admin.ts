import "server-only";
import { createClient } from "./supabase/server";
import { requireRole } from "./auth";
import type { Role } from "./types";

/** Returns a user-scoped Supabase client after checking the caller's role. RLS enforces the same rules in the DB. */
export async function adminCtx(min: Role = "manager") {
  const profile = await requireRole(min);
  const sb = await createClient();
  return { sb, profile };
}

export async function logAdmin(
  sb: Awaited<ReturnType<typeof createClient>>,
  actorId: string,
  action: string,
  entity: string,
  entityId: string | null,
  details: Record<string, unknown> = {},
) {
  await sb.from("admin_audit_log").insert({ actor_id: actorId, action, entity, entity_id: entityId, details });
}
