import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { checkoutSchema, fieldErrors } from "@/lib/validation";
import { isSupabaseConfigured, siteUrl, stripeMode } from "@/lib/config";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { getSettings, mapCompetition } from "@/lib/data";
import { ageFrom, effectiveStatus } from "@/lib/format";
import { getStripe } from "@/lib/stripe";
import { allocateAndConfirm } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

/* eslint-disable @typescript-eslint/no-explicit-any */
const fail = (error: string, status = 400, fields?: Record<string, string>) => NextResponse.json({ error, fields }, { status });

export async function POST(req: Request) {
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) return fail("Checkout is unavailable in demo mode. Connect Supabase first.", 503);

  // 1. Who is buying?
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return fail("Please sign in to check out.", 401);
  if (!rateLimit(`checkout:${user.id}`, 10)) return fail("Too many checkout attempts. Please wait a minute.", 429);
  const { data: profile } = await sb.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.is_blocked) return fail("Your account cannot place orders. Please contact us.", 403);

  // 2. Validate input
  const parsed = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Please check the highlighted fields.", 400, fieldErrors(parsed.error));
  const input = parsed.data;

  // 3. Is paid entry permitted right now?
  const settings = await getSettings();
  const mode = stripeMode();
  if (settings.entryModel === "free_only") return fail("Paid entries are not available. Please use the free entry route.", 403);
  if (mode === "none") return fail("Payments are not configured yet (STRIPE_SECRET_KEY missing).", 503);
  if (mode === "live" && !(settings.paidEntriesEnabled && settings.livePaymentsApproved && settings.legalReviewConfirmedAt)) {
    return fail("Paid entries are not yet open. The legal review and payment approval must be confirmed in Admin → Settings.", 403);
  }

  // 4. Eligibility
  if (!profile.date_of_birth || ageFrom(profile.date_of_birth) < settings.minAge) return fail(`You must be ${settings.minAge} or over to enter.`, 403);
  if (!profile.region || !settings.allowedRegions.includes(profile.region)) return fail("Sorry, competitions are not open in your region. Update your region in your account if this is wrong.", 403);

  // 5. Re-price everything from the database (never trust the browser's prices)
  const admin = createAdminClient();
  const ids = Array.from(new Set(input.items.map((i) => i.competitionId)));
  const { data: rows } = await admin.from("competitions").select("*").in("id", ids);
  const comps = new Map((rows ?? []).map((r: any) => [r.id, mapCompetition(r)]));
  const needsAnswers = settings.entryModel === "skill_based";
  const { data: answers } = needsAnswers ? await admin.from("competition_answers").select("*").in("competition_id", ids) : { data: [] as any[] };
  const correct = new Map((answers ?? []).map((a: any) => [a.competition_id, a.correct_index]));

  const lines: { competition_id: string; quantity: number; unit_price_pence: number; answer_index: number | null; answer_correct: boolean | null; title: string }[] = [];
  for (const item of input.items) {
    const c = comps.get(item.competitionId);
    if (!c) return fail("One of the competitions in your basket no longer exists.");
    if (effectiveStatus(c) !== "live") return fail(`${c.title} is no longer open for entries.`);
    if (c.isDemo && mode === "live") return fail(`${c.title} is a demonstration competition and cannot be entered.`);
    if (c.entryPrice <= 0) return fail(`${c.title} is free to enter — please use the free entry route.`);
    const remaining = c.maxEntries - c.entriesSold;
    if (item.quantity > remaining) return fail(`Only ${remaining} entries remain for ${c.title}.`);
    const { count } = await admin.from("entries").select("id", { count: "exact", head: true }).eq("competition_id", c.id).eq("user_id", user.id);
    if ((count ?? 0) + item.quantity > c.maxPerPerson) return fail(`You can have at most ${c.maxPerPerson} entries in ${c.title} (you already have ${count ?? 0}).`);

    let answerCorrect: boolean | null = null;
    if (needsAnswers && c.question) {
      if (item.answerIndex == null) return fail(`Please answer the question for ${c.title}.`);
      answerCorrect = correct.get(c.id) === item.answerIndex;
      if (!answerCorrect && settings.wrongAnswerPolicy === "block_purchase") return fail(`Your answer for ${c.title} is incorrect.`);
    }
    lines.push({ competition_id: c.id, quantity: item.quantity, unit_price_pence: c.entryPrice, answer_index: item.answerIndex, answer_correct: answerCorrect, title: c.title });
  }
  const subtotal = lines.reduce((n, l) => n + l.quantity * l.unit_price_pence, 0);

  // 6. Discount code
  let discount = 0;
  let discountCode: string | null = null;
  if (input.discountCode) {
    const { data: dc } = await admin.from("discount_codes").select("*").eq("code", input.discountCode).maybeSingle();
    const valid = dc && dc.active && (!dc.expires_at || new Date(dc.expires_at) > new Date()) && (dc.max_redemptions == null || dc.redemptions < dc.max_redemptions);
    if (!valid) return fail("That discount code is not valid.", 400, { discountCode: "Invalid or expired code" });
    discount = dc.percent_off ? Math.round((subtotal * dc.percent_off) / 100) : Math.min(subtotal, dc.amount_off_pence);
    discountCode = dc.code;
  }
  const total = subtotal - discount;
  if (total > 0 && total < 30) return fail("Order total must be at least £0.30 after discounts.");

  // 7. Create the pending order
  const referral = (await cookies()).get("apex_ref")?.value || profile.referred_by || null;
  const { data: order, error: orderErr } = await admin
    .from("orders")
    .insert({
      user_id: user.id,
      email: profile.email,
      billing: input.billing,
      subtotal_pence: subtotal,
      discount_pence: discount,
      total_pence: total,
      discount_code: discountCode,
      referral_code: referral && referral !== profile.referral_code ? referral : null,
      terms_accepted_at: new Date().toISOString(),
      is_test: mode !== "live",
    })
    .select("*")
    .single();
  if (orderErr || !order) {
    console.error("order insert", orderErr);
    return fail("Could not create your order. Please try again.", 500);
  }
  const { error: itemsErr } = await admin.from("order_items").insert(lines.map(({ title: _t, ...l }) => ({ ...l, order_id: order.id })));
  if (itemsErr) {
    console.error("order items", itemsErr);
    return fail("Could not create your order. Please try again.", 500);
  }

  // 8. Zero-total orders (100% discount) skip payment
  if (total === 0) {
    await allocateAndConfirm(order.id, null);
    return NextResponse.json({ url: `${siteUrl}/checkout/success?order=${order.id}` });
  }

  // 9. Stripe Checkout (card details are entered on Stripe's hosted page — never on our servers)
  const stripe = getStripe();
  let couponId: string | undefined;
  if (discount > 0) {
    const coupon = await stripe.coupons.create({ amount_off: discount, currency: "gbp", duration: "once", name: discountCode ?? "Discount", max_redemptions: 1 });
    couponId = coupon.id;
  }
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    currency: "gbp",
    customer_email: profile.email,
    client_reference_id: order.id,
    metadata: { order_id: order.id, order_number: order.order_number },
    payment_intent_data: { metadata: { order_id: order.id, order_number: order.order_number } },
    line_items: lines.map((l) => ({
      quantity: l.quantity,
      price_data: { currency: "gbp", unit_amount: l.unit_price_pence, product_data: { name: `${l.title} — competition entry` } },
    })),
    discounts: couponId ? [{ coupon: couponId }] : undefined,
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/checkout?cancelled=1`,
  });
  await admin.from("orders").update({ stripe_session_id: session.id }).eq("id", order.id);
  return NextResponse.json({ url: session.url });
}
