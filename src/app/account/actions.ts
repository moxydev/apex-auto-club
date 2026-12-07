"use server";

import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, siteUrl } from "@/lib/config";
import { fieldErrors, loginSchema, profileSchema, registerSchema, emailSchema } from "@/lib/validation";
import { getSettings } from "@/lib/data";
import { ageFrom } from "@/lib/format";
import { sendEmail, welcomeEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

const DEMO: FormState = { errors: { form: "Demo mode: connect Supabase (see README) to enable accounts." } };

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0] ?? "local";
}

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return DEMO;
  if (!rateLimit(`reg:${await ip()}`, 5, 600_000)) return { errors: { form: "Too many attempts. Try again later." } };
  const parsed = registerSchema.safeParse({
    firstName: fd.get("firstName"),
    lastName: fd.get("lastName"),
    email: fd.get("email"),
    password: fd.get("password"),
    dateOfBirth: fd.get("dateOfBirth"),
    region: fd.get("region"),
    marketingConsent: fd.get("marketingConsent") === "on",
    acceptTerms: fd.get("acceptTerms") === "on",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const settings = await getSettings();
  if (ageFrom(d.dateOfBirth) < settings.minAge) return { errors: { dateOfBirth: `You must be ${settings.minAge} or over to register.` } };
  if (!settings.allowedRegions.includes(d.region)) return { errors: { region: "Sorry, our competitions are not currently open in your area." } };

  const referredBy = (await cookies()).get("apex_ref")?.value ?? "";
  const sb = await createClient();
  const { error } = await sb.auth.signUp({
    email: d.email,
    password: d.password,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback?next=/account`,
      data: {
        first_name: d.firstName,
        last_name: d.lastName,
        date_of_birth: d.dateOfBirth,
        region: d.region,
        marketing_consent: d.marketingConsent,
        referred_by: referredBy,
      },
    },
  });
  if (error) return { errors: { form: error.message } };
  await sendEmail({ to: d.email, subject: "Welcome to APEX AUTO CLUB", html: welcomeEmail(d.firstName) });
  return { ok: true, message: "Account created. Check your email to confirm your address, then sign in." };
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return DEMO;
  if (!rateLimit(`login:${await ip()}`, 10, 300_000)) return { errors: { form: "Too many attempts. Try again in a few minutes." } };
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const sb = await createClient();
  const { error } = await sb.auth.signInWithPassword(parsed.data);
  if (error) return { errors: { form: "Incorrect email or password, or your email isn't confirmed yet." } };
  const next = String(fd.get("next") || "/account");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/account");
}

export async function logoutAction() {
  if (isSupabaseConfigured) {
    const sb = await createClient();
    await sb.auth.signOut();
  }
  redirect("/");
}

export async function resetRequestAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return DEMO;
  const email = emailSchema.safeParse(fd.get("email"));
  if (!email.success) return { errors: { email: "Enter a valid email address" } };
  if (!rateLimit(`reset:${await ip()}`, 3, 600_000)) return { errors: { form: "Too many attempts. Try again later." } };
  const sb = await createClient();
  await sb.auth.resetPasswordForEmail(email.data, { redirectTo: `${siteUrl}/auth/callback?next=/account/update-password` });
  return { ok: true, message: "If an account exists for that email, a reset link is on its way." };
}

export async function updatePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return DEMO;
  const pw = String(fd.get("password") || "");
  if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return { errors: { password: "Use at least 10 characters including a letter and a number" } };
  if (pw !== fd.get("confirm")) return { errors: { confirm: "Passwords don't match" } };
  const sb = await createClient();
  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) return { errors: { form: error.message } };
  return { ok: true, message: "Password updated." };
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return DEMO;
  const parsed = profileSchema.safeParse({
    firstName: fd.get("firstName"),
    lastName: fd.get("lastName"),
    phone: fd.get("phone"),
    addressLine1: fd.get("addressLine1"),
    addressLine2: fd.get("addressLine2"),
    city: fd.get("city"),
    postcode: fd.get("postcode"),
    region: fd.get("region"),
    marketingConsent: fd.get("marketingConsent") === "on",
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { errors: { form: "Please sign in again." } };
  const { data: current } = await sb.from("profiles").select("marketing_consent").eq("id", user.id).single();
  const { error } = await sb
    .from("profiles")
    .update({
      first_name: d.firstName,
      last_name: d.lastName,
      phone: d.phone || null,
      address_line1: d.addressLine1 || null,
      address_line2: d.addressLine2 || null,
      city: d.city || null,
      postcode: d.postcode || null,
      region: d.region,
      marketing_consent: d.marketingConsent,
      ...(current && current.marketing_consent !== d.marketingConsent ? { marketing_consent_at: new Date().toISOString() } : {}),
    })
    .eq("id", user.id);
  if (error) return { errors: { form: error.message } };
  revalidatePath("/account");
  return { ok: true, message: "Details saved." };
}
