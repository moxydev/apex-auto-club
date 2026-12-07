import { NextResponse } from "next/server";
import { newsletterSchema } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  if (!rateLimit(`nl:${clientIp(req)}`, 5)) return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  const body = await req.json().catch(() => null);
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  if (parsed.data.website) return NextResponse.json({ message: "Thanks!" }); // bot honeypot

  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ message: "Demo mode: sign-up validated but not stored (connect Supabase to save subscribers)." });
  }
  const sb = createAdminClient();
  const { error } = await sb.from("newsletter_subscribers").upsert(
    {
      email: parsed.data.email,
      consent_text: "I'd like to receive emails about new competitions, winners and offers.",
      source: typeof body?.source === "string" ? body.source.slice(0, 40) : null,
      unsubscribed_at: null,
    },
    { onConflict: "email" },
  );
  if (error) {
    console.error("newsletter", error);
    return NextResponse.json({ error: "Could not sign you up right now." }, { status: 500 });
  }
  return NextResponse.json({ message: "You're on the list. Welcome to the club." });
}
