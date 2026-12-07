import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { basketReminderEmail, sendEmail } from "@/lib/email";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Runs daily on Vercel Hobby (see vercel.json); hourly works too on paid plans. Sends ONE reminder per abandoned basket, and
// only to customers who have opted in to marketing emails.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  const sb = createAdminClient();
  const cutoff = new Date(Date.now() - 2 * 3600_000).toISOString();
  const oldest = new Date(Date.now() - 72 * 3600_000).toISOString();
  const { data: baskets } = await sb
    .from("saved_baskets")
    .select("user_id, items, updated_at, profiles:user_id(email, marketing_consent, is_blocked)")
    .is("reminder_sent_at", null)
    .lt("updated_at", cutoff)
    .gt("updated_at", oldest)
    .limit(200);

  let sent = 0;
  for (const b of (baskets ?? []) as any[]) {
    const p = Array.isArray(b.profiles) ? b.profiles[0] : b.profiles;
    if (!p?.marketing_consent || p.is_blocked || !Array.isArray(b.items) || b.items.length === 0) continue;
    await sendEmail({ to: p.email, subject: "Your APEX AUTO CLUB basket is waiting", html: basketReminderEmail(b.items) });
    await sb.from("saved_baskets").update({ reminder_sent_at: new Date().toISOString() }).eq("user_id", b.user_id);
    sent++;
  }
  return NextResponse.json({ sent });
}
