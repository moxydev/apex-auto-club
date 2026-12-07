import type { Competition, CompetitionStatus } from "./types";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const gbp0 = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

export const money = (pence: number) => gbp.format(pence / 100);
export const moneyWhole = (pence: number) => gbp0.format(pence / 100);
export const num = (n: number) => n.toLocaleString("en-GB");

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  });
}

export function dateOnly(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
}

/** Status shown to customers, accounting for closing time and capacity. */
export function effectiveStatus(c: Pick<Competition, "status" | "closesAt" | "opensAt" | "entriesSold" | "maxEntries">): CompetitionStatus {
  if (c.status === "live") {
    const now = Date.now();
    if (new Date(c.closesAt).getTime() <= now) return "closed";
    if (new Date(c.opensAt).getTime() > now) return "scheduled";
    if (c.entriesSold >= c.maxEntries) return "sold_out";
  }
  return c.status;
}

export const statusLabel: Record<CompetitionStatus, string> = {
  draft: "Draft",
  scheduled: "Opening soon",
  live: "Live",
  sold_out: "Sold out",
  closed: "Closed",
  drawn: "Winner drawn",
  cancelled: "Cancelled",
};

/** Countdown only shows in the final 7 days; before that we lead with "closes when sold out". */
export function inFinalWeek(closesAt: string) {
  return new Date(closesAt).getTime() - Date.now() <= 7 * 86_400_000;
}

export function percentSold(c: Pick<Competition, "entriesSold" | "maxEntries">) {
  return Math.min(100, Math.round((c.entriesSold / c.maxEntries) * 100));
}

export function ageFrom(dob: string) {
  const d = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
