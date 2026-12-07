import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

type CookieToSet = { name: string; value: string; options: CookieOptions };
import { createClient as createJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "../config";

/** Supabase client acting as the signed-in user (RLS applies). */
export async function createClient() {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured. See .env.example.");
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet: CookieToSet[]) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component — middleware refreshes the session instead.
        }
      },
    },
  });
}

/** Anonymous read client that does not touch cookies (safe for static rendering). */
export function createPublicClient() {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured.");
  return createJsClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
}

/**
 * Service-role client — bypasses RLS. SERVER ONLY.
 * Used for: allocating entries after verified payment, creating orders after
 * server-side validation, newsletter/contact inserts, CSV exports.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  return createJsClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false } });
}
