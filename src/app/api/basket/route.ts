import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  items: z.array(z.object({ competitionId: z.string().max(64), title: z.string().max(160), quantity: z.number().int().min(1).max(1000) })).max(20),
});

// Saves the signed-in user's basket server-side (used for consented reminder emails).
export async function POST(req: Request) {
  if (!isSupabaseConfigured) return NextResponse.json({ ok: true });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid basket" }, { status: 400 });
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: true });
  if (parsed.data.items.length === 0) {
    await sb.from("saved_baskets").delete().eq("user_id", user.id);
  } else {
    await sb.from("saved_baskets").upsert({ user_id: user.id, items: parsed.data.items, updated_at: new Date().toISOString(), reminder_sent_at: null });
  }
  return NextResponse.json({ ok: true });
}
