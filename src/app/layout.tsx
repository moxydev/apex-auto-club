import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource-variable/inter";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BasketProvider } from "@/components/BasketProvider";
import { CookieBanner } from "@/components/CookieBanner";
import { getSettings } from "@/lib/data";
import { getProfile, hasRole } from "@/lib/auth";
import { isSupabaseConfigured, siteUrl } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "APEX AUTO CLUB — Win Big. Drive Different.", template: "%s | APEX AUTO CLUB" },
  description:
    "Premium UK car prize competitions. Transparent entry caps, clear closing dates, a free entry route and published draw records.",
  openGraph: { type: "website", siteName: "APEX AUTO CLUB", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#080808", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, profile] = await Promise.all([getSettings(), getProfile()]);
  return (
    <html lang="en-GB">
      <body className="bg-grain">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        {!isSupabaseConfigured && (
          <div className="bg-amber-500 px-4 py-2 text-center text-xs font-semibold text-ink">
            DEMO MODE — no database connected. Browsing works; sign-in, checkout and admin need Supabase keys (see README).
          </div>
        )}
        {settings.promoBannerEnabled && settings.promoBannerText && (
          <div className="border-b border-gold/30 bg-charcoal px-4 py-2 text-center text-xs tracking-wide text-gold-light">
            {settings.promoBannerLink ? (
              <Link href={settings.promoBannerLink} className="hover:underline">
                {settings.promoBannerText}
              </Link>
            ) : (
              settings.promoBannerText
            )}
          </div>
        )}
        <BasketProvider signedIn={!!profile}>
          <Header signedIn={!!profile} isStaff={hasRole(profile, "support")} />
          <main id="main">{children}</main>
          <Footer settings={settings} />
        </BasketProvider>
        <CookieBanner />
      </body>
    </html>
  );
}
