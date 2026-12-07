import type { MetadataRoute } from "next";
import { getCompetitions } from "@/lib/data";
import { siteUrl } from "@/lib/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const comps = (await getCompetitions({ includeFinished: true })).filter((c) => !c.isDemo);
  const staticPaths = ["", "/competitions", "/how-it-works", "/winners", "/about", "/contact", "/faqs", "/free-entry", "/terms", "/privacy", "/cookies", "/refunds", "/responsible-participation"];
  return [
    ...staticPaths.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...comps.map((c) => ({ url: `${siteUrl}/competitions/${c.slug}`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.9 })),
  ];
}
