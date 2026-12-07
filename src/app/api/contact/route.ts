import { NextResponse } from "next/server";
import { contactSchema, fieldErrors } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/config";
import { createAdminClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";

export async function POST(req: Request) {
  if (!rateLimit(`contact:${clientIp(req)}`, 3)) return NextResponse.json({ error: "Too many messages. Please wait a minute." }, { status: 429 });
  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ fields: fieldErrors(parsed.error) }, { status: 400 });
  const { website, ...msg } = parsed.data;
  if (website) return NextResponse.json({ ok: true });

  if (isSupabaseConfigured && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { error } = await createAdminClient().from("contact_messages").insert(msg);
    if (error) {
      console.error("contact", error);
      return NextResponse.json({ error: "Could not send your message right now." }, { status: 500 });
    }
  } else {
    console.info("[contact:demo]", msg.email, msg.subject);
  }
  const notify = process.env.CONTACT_NOTIFY_EMAIL;
  if (notify) await sendEmail({ to: notify, subject: `New enquiry: ${msg.subject}`, html: `<p>From ${msg.name} (${msg.email})</p><p>${msg.message.replace(/</g, "&lt;")}</p>` });
  return NextResponse.json({ ok: true });
}
