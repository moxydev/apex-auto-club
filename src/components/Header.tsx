"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useBasket } from "./BasketProvider";

const NAV = [
  { href: "/competitions", label: "Competitions" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/winners", label: "Winners" },
  { href: "/about", label: "About" },
  { href: "/faqs", label: "FAQs" },
];

export function Header({ signedIn, isStaff }: { signedIn: boolean; isStaff: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { count, ready } = useBasket();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-300 ${
        scrolled || open ? "border-b border-white/10 bg-ink/95 backdrop-blur" : "bg-transparent"
      }`}
    >
      <div className="container-x flex h-20 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-8 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`font-display text-sm uppercase tracking-[0.2em] transition hover:text-gold ${
                pathname.startsWith(n.href) ? "text-gold" : "text-white/75"
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          {isStaff && (
            <Link href="/admin" className="btn-ghost hidden text-xs sm:inline-flex">
              Admin
            </Link>
          )}
          <Link href={signedIn ? "/account" : "/account/login"} className="btn-ghost text-xs" aria-label="My account">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
            </svg>
            <span className="hidden md:inline">{signedIn ? "Account" : "Sign in"}</span>
          </Link>
          <Link href="/basket" className="btn-ghost relative text-xs" aria-label={`Basket, ${count} entries`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            {ready && count > 0 && (
              <span className="absolute right-1 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
          <button
            className="btn-ghost lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" className="container-x border-t border-white/10 pb-8 pt-4 lg:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="block border-b border-white/5 py-4 font-display text-xl uppercase tracking-[0.15em] text-white/85">
              {n.label}
            </Link>
          ))}
          <Link href="/contact" className="block border-b border-white/5 py-4 font-display text-xl uppercase tracking-[0.15em] text-white/85">
            Contact
          </Link>
          {isStaff && (
            <Link href="/admin" className="block py-4 font-display text-xl uppercase tracking-[0.15em] text-gold">
              Admin dashboard
            </Link>
          )}
          <Link href="/competitions" className="btn-gold mt-6 w-full">
            Enter competitions
          </Link>
        </nav>
      )}
    </header>
  );
}
