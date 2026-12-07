import "server-only";
import demoJson from "@/data/demo-competitions.json";
import { isSupabaseConfigured } from "./config";
import { createPublicClient } from "./supabase/server";
import type { Competition, SiteSettings, Testimonial, Winner, BodyStyle } from "./types";

// ---------------------------------------------------------------------------
// Row mappers
// ---------------------------------------------------------------------------
/* eslint-disable @typescript-eslint/no-explicit-any */
export function mapCompetition(r: any): Competition {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    make: r.make,
    model: r.model,
    year: r.year,
    specs: Array.isArray(r.specs) ? r.specs : [],
    description: r.description ?? "",
    prizeValue: r.prize_value_pence,
    cashAlternative: r.cash_alternative_pence,
    entryPrice: r.entry_price_pence,
    maxEntries: r.max_entries,
    maxPerPerson: r.max_entries_per_person,
    entriesSold: r.entries_sold,
    opensAt: r.opens_at,
    closesAt: r.closes_at,
    status: r.status,
    isFeatured: r.is_featured,
    isDemo: r.is_demo,
    question: r.question,
    answerOptions: r.answer_options,
    drawMethodSummary: r.draw_method_summary,
    accent: r.accent || "#C9A45C",
    bodyStyle: (r.body_style || "coupe") as BodyStyle,
    images: (r.competition_images || [])
      .sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map((i: any) => ({ url: i.url, alt: i.alt })),
  };
}

export function mapSettings(r: any): SiteSettings {
  return {
    entryModel: r.entry_model,
    paidEntriesEnabled: r.paid_entries_enabled,
    livePaymentsApproved: r.live_payments_approved,
    legalReviewConfirmedAt: r.legal_review_confirmed_at,
    legalReviewReference: r.legal_review_reference,
    wrongAnswerPolicy: r.wrong_answer_policy,
    allowedRegions: r.allowed_regions ?? [],
    minAge: r.min_age,
    companyName: r.company_name,
    companyNumber: r.company_number,
    registeredAddress: r.registered_address,
    contactEmail: r.contact_email,
    contactPhone: r.contact_phone,
    freeEntryPostalAddress: r.free_entry_postal_address,
    promoBannerEnabled: r.promo_banner_enabled,
    promoBannerText: r.promo_banner_text,
    promoBannerLink: r.promo_banner_link,
  };
}

// ---------------------------------------------------------------------------
// Demo-mode data (used only when Supabase env vars are absent)
// ---------------------------------------------------------------------------
const DAY = 86_400_000;
function demoCompetitions(): Competition[] {
  const now = Date.now();
  return (demoJson as any[]).map((c, i) => ({
    id: `demo-${i + 1}`,
    slug: c.slug,
    title: c.title,
    make: c.make,
    model: c.model,
    year: c.year,
    specs: c.specs,
    description: c.description,
    prizeValue: c.prizeValue,
    cashAlternative: c.cashAlternative,
    entryPrice: c.entryPrice,
    maxEntries: c.maxEntries,
    maxPerPerson: c.maxPerPerson,
    entriesSold: c.sold,
    opensAt: new Date(now - 3 * DAY).toISOString(),
    closesAt: new Date(Math.ceil((now + c.closesInDays * DAY) / 3_600_000) * 3_600_000).toISOString(),
    status: "live",
    isFeatured: c.featured,
    isDemo: true,
    question: c.question,
    answerOptions: c.answers,
    drawMethodSummary: "Demonstration only. The real selection method will be published before any competition closes.",
    accent: c.accent,
    bodyStyle: c.body,
    images: [],
  }));
}

export const demoSettings: SiteSettings = {
  entryModel: "paid_with_free_route",
  paidEntriesEnabled: false,
  livePaymentsApproved: false,
  legalReviewConfirmedAt: null,
  legalReviewReference: null,
  wrongAnswerPolicy: "entry_ineligible",
  allowedRegions: ["england", "wales"],
  minAge: 18,
  companyName: "APEX AUTO CLUB LTD (demo — replace)",
  companyNumber: "00000000 (demo — replace)",
  registeredAddress: "Registered address to be confirmed",
  contactEmail: "hello@example.co.uk",
  contactPhone: null,
  freeEntryPostalAddress: "Free entry postal address to be confirmed",
  promoBannerEnabled: true,
  promoBannerText: "DEMONSTRATION SITE — competitions shown are examples and are not open for entry.",
  promoBannerLink: "/how-it-works",
};

const demoWinners: Winner[] = [
  { id: "dw1", firstName: "Example", location: "Manchester", prizeTitle: "Example: Volkswagen Golf R", drawDate: new Date(Date.now() - 30 * DAY).toISOString(), photoUrl: null, videoUrl: null, story: "Demonstration entry showing how a real winner announcement will look.", isDemo: true, competitionSlug: null },
  { id: "dw2", firstName: "Example", location: "Bristol", prizeTitle: "Example: Ford Mustang GT", drawDate: new Date(Date.now() - 60 * DAY).toISOString(), photoUrl: null, videoUrl: null, story: "Demonstration entry showing how a real winner announcement will look.", isDemo: true, competitionSlug: null },
];

// ---------------------------------------------------------------------------
// Public queries
// ---------------------------------------------------------------------------
const COMP_SELECT = "*, competition_images(url, alt, sort_order)";

export async function getCompetitions(opts: { featured?: boolean; includeFinished?: boolean } = {}): Promise<Competition[]> {
  if (!isSupabaseConfigured) {
    const all = demoCompetitions();
    return opts.featured ? all.filter((c) => c.isFeatured) : all;
  }
  const sb = createPublicClient();
  let q = sb.from("competitions").select(COMP_SELECT).order("closes_at", { ascending: true });
  q = opts.includeFinished ? q.neq("status", "draft") : q.in("status", ["live", "scheduled", "sold_out"]);
  if (opts.featured) q = q.eq("is_featured", true);
  const { data, error } = await q;
  if (error) {
    console.error("getCompetitions", error);
    return [];
  }
  return (data ?? []).map(mapCompetition);
}

export async function getFinishedCompetitions(): Promise<Competition[]> {
  if (!isSupabaseConfigured) return [];
  const sb = createPublicClient();
  const { data } = await sb.from("competitions").select(COMP_SELECT).in("status", ["closed", "drawn"]).order("closes_at", { ascending: false }).limit(24);
  return (data ?? []).map(mapCompetition);
}

export async function getCompetitionBySlug(slug: string): Promise<Competition | null> {
  if (!isSupabaseConfigured) return demoCompetitions().find((c) => c.slug === slug) ?? null;
  const sb = createPublicClient();
  const { data } = await sb.from("competitions").select(COMP_SELECT).eq("slug", slug).neq("status", "draft").maybeSingle();
  return data ? mapCompetition(data) : null;
}

export async function getSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured) return demoSettings;
  const sb = createPublicClient();
  const { data } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return data ? mapSettings(data) : demoSettings;
}

export async function getWinners(limit = 24): Promise<Winner[]> {
  if (!isSupabaseConfigured) return demoWinners;
  const sb = createPublicClient();
  const { data } = await sb
    .from("winners")
    .select("*, competitions(slug)")
    .eq("published", true)
    .order("draw_date", { ascending: false })
    .limit(limit);
  return (data ?? []).map((w: any) => ({
    id: w.id,
    firstName: w.first_name,
    location: w.location,
    prizeTitle: w.prize_title,
    drawDate: w.draw_date,
    photoUrl: w.photo_url,
    videoUrl: w.video_url,
    story: w.story,
    isDemo: w.is_demo,
    competitionSlug: w.competitions?.slug ?? null,
  }));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  if (!isSupabaseConfigured) return [];
  const sb = createPublicClient();
  const { data } = await sb.from("testimonials").select("*").eq("published", true).eq("verified", true).eq("is_demo", false).limit(6);
  return (data ?? []).map((t: any) => ({ id: t.id, name: t.name, location: t.location, quote: t.quote, rating: t.rating }));
}

export interface PublishedDraw {
  competitionTitle: string;
  competitionSlug: string;
  method: string | null;
  methodDetails: string | null;
  observer: string | null;
  drawnAt: string | null;
  winningEntryNumber: number | null;
  eligibleEntries: number | null;
  totalEntries: number | null;
  evidenceUrl: string | null;
  liveStreamUrl: string | null;
  publishedAt: string | null;
  log: { action: string; created_at: string }[];
}

export async function getPublishedDraws(): Promise<PublishedDraw[]> {
  if (!isSupabaseConfigured) return [];
  const sb = createPublicClient();
  const { data } = await sb
    .from("draws")
    .select("id, method, method_details, independent_observer, drawn_at, winning_entry_number, eligible_entries, total_entries, evidence_url, live_stream_url, published_at, competitions(title, slug)")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(20);
  const { data: logRows } = await sb.rpc("public_draw_log");
  return (data ?? []).map((d: any) => ({
    competitionTitle: d.competitions?.title,
    competitionSlug: d.competitions?.slug,
    method: d.method,
    methodDetails: d.method_details,
    observer: d.independent_observer,
    drawnAt: d.drawn_at,
    winningEntryNumber: d.winning_entry_number,
    eligibleEntries: d.eligible_entries,
    totalEntries: d.total_entries,
    evidenceUrl: d.evidence_url,
    liveStreamUrl: d.live_stream_url,
    publishedAt: d.published_at,
    log: ((logRows ?? []) as any[]).filter((l) => l.draw_id === d.id),
  }));
}
