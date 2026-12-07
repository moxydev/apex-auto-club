import Link from "next/link";
import { ApexMark } from "./Logo";
import { social } from "@/lib/config";
import type { SiteSettings } from "@/lib/types";

const cols = [
  {
    title: "Competitions",
    links: [
      { href: "/competitions", label: "Live competitions" },
      { href: "/winners", label: "Winners & draw results" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/free-entry", label: "Free entry route" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact us" },
      { href: "/faqs", label: "FAQs" },
      { href: "/responsible-participation", label: "Responsible participation" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms & conditions" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/cookies", label: "Cookie policy" },
      { href: "/refunds", label: "Refund policy" },
    ],
  },
];

export function Footer({ settings }: { settings: SiteSettings }) {
  return (
    <footer className="relative mt-24 border-t border-gold/30 bg-ink">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="flex items-center gap-3">
            <ApexMark className="h-10 w-10" />
            <div className="leading-none">
              <div className="font-display text-2xl font-bold tracking-[0.28em]">APEX</div>
              <div className="font-display text-[0.62rem] font-semibold tracking-[0.52em] text-gold">AUTO CLUB</div>
            </div>
          </div>
          <p className="mt-6 max-w-sm font-display text-lg uppercase tracking-[0.25em] text-white/80">Win big. Drive different.</p>
          <p className="mt-4 max-w-sm text-sm text-white/50">
            Premium car prize competitions operated from England. Every competition shows its closing date, entry cap, prize
            details and free entry route up front.
          </p>
          <div className="mt-6 flex gap-5 text-sm">
            <a href={social.instagram} target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-gold">
              Instagram
            </a>
            <a href={social.facebook} target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-gold">
              Facebook
            </a>
            <a href={social.tiktok} target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-gold">
              TikTok
            </a>
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h3 className="eyebrow mb-5">{c.title}</h3>
            <ul className="space-y-3 text-sm">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-white/60 transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-3 py-6 text-xs text-white/40 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.companyName}. Company no. {settings.companyNumber}. {settings.registeredAddress}.
          </p>
          <p>18+ only. Entrants must meet the eligibility rules in our terms. Please participate responsibly.</p>
        </div>
      </div>
    </footer>
  );
}
