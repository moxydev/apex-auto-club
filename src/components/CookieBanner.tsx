"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// Only strictly necessary cookies are used by default. If you add analytics or
// marketing pixels (Meta, TikTok), load them ONLY when consent === "all".
export function CookieBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (!localStorage.getItem("apex_cookie_consent")) setShow(true);
    } catch {
      /* ignore */
    }
  }, []);
  function choose(v: "essential" | "all") {
    try {
      localStorage.setItem("apex_cookie_consent", v);
      document.cookie = `apex_cookie_consent=${v}; max-age=${60 * 60 * 24 * 180}; path=/; samesite=lax`;
    } catch {
      /* ignore */
    }
    setShow(false);
  }
  if (!show) return null;
  return (
    <div role="dialog" aria-label="Cookie preferences" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl border border-white/15 bg-charcoal/95 p-5 shadow-2xl backdrop-blur sm:inset-x-6">
      <p className="text-sm text-white/80">
        We use essential cookies to run this site (sign-in, basket, security). With your permission we&apos;d also use optional
        analytics and marketing cookies. Read our{" "}
        <Link href="/cookies" className="text-gold underline">
          cookie policy
        </Link>
        .
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button onClick={() => choose("all")} className="btn-gold px-5 py-2.5">
          Accept all
        </button>
        <button onClick={() => choose("essential")} className="btn-outline px-5 py-2.5">
          Essential only
        </button>
      </div>
    </div>
  );
}
