// Central place to read environment configuration.

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

/** "test" | "live" | "none" — derived from the secret key prefix (server only). */
export function stripeMode(): "test" | "live" | "none" {
  const key = process.env.STRIPE_SECRET_KEY || "";
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "test";
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "live";
  return "none";
}

export const social = {
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://instagram.com/",
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://facebook.com/",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || "https://tiktok.com/",
};

export const REGIONS: { value: string; label: string }[] = [
  { value: "england", label: "England" },
  { value: "wales", label: "Wales" },
  { value: "scotland", label: "Scotland" },
  { value: "northern_ireland", label: "Northern Ireland" },
  { value: "other", label: "Outside the UK" },
];
