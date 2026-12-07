"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function Countdown({ to, size = "md" }: { to: string; size?: "sm" | "md" | "lg" }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (now === null) {
    return <div data-countdown={to} data-size={size} className={size === "lg" ? "h-[74px]" : "h-[46px]"} aria-hidden="true" />;
  }
  const left = target - now;
  if (left <= 0) return <p className="font-display text-sm uppercase tracking-widest text-white/60">Closed</p>;
  const p = parts(left);
  const cells = [
    { v: p.d, l: "Days" },
    { v: p.h, l: "Hrs" },
    { v: p.m, l: "Min" },
    { v: p.s, l: "Sec" },
  ];
  const big = size === "lg";
  return (
    <div className="flex gap-1.5" role="timer" aria-label={`${p.d} days ${p.h} hours ${p.m} minutes remaining`}>
      {cells.map((c) => (
        <div
          key={c.l}
          className={`flex flex-col items-center justify-center border border-white/10 bg-ink/80 ${big ? "min-w-[68px] px-3 py-2.5" : "min-w-[48px] px-2 py-1.5"}`}
        >
          <span className={`font-display font-semibold tabular-nums leading-none ${big ? "text-3xl" : "text-lg"} ${left < 86_400_000 ? "text-gold" : "text-white"}`}>
            {String(c.v).padStart(2, "0")}
          </span>
          <span className="mt-1 text-[9px] uppercase tracking-widest text-white/45">{c.l}</span>
        </div>
      ))}
    </div>
  );
}
