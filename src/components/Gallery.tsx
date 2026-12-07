"use client";

import { useState } from "react";
import type { Competition } from "@/lib/types";
import { CarArt } from "./CarArt";

const SCENES = [
  { name: "Studio", bg: "bg-[radial-gradient(ellipse_at_50%_75%,#303030_0%,#0b0b0b_70%)]" },
  { name: "Night", bg: "bg-[radial-gradient(ellipse_at_30%_20%,#1a2238_0%,#06070b_70%)]" },
  { name: "Golden hour", bg: "bg-[radial-gradient(ellipse_at_80%_30%,#4a3517_0%,#120d06_70%)]" },
  { name: "Track", bg: "bg-[linear-gradient(180deg,#1a1a1a_0%,#0c0c0c_60%,#262626_100%)]" },
];

export function Gallery({ c }: { c: Competition }) {
  const [i, setI] = useState(0);
  const hasPhotos = c.images.length > 0;
  const count = hasPhotos ? c.images.length : SCENES.length;

  return (
    <div data-gallery>
      <div className="relative aspect-[16/10] overflow-hidden border border-white/10">
        {hasPhotos ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.images[i].url} alt={c.images[i].alt || c.title} className="h-full w-full object-cover" />
        ) : (
          <div className={`flex h-full items-end justify-center transition-colors duration-700 ${SCENES[i].bg}`}>
            <div className="absolute inset-x-0 bottom-[17%] h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
            <CarArt key={i} style={c.bodyStyle} accent={c.accent} className={`relative mb-[4%] w-[86%] animate-drive ${i % 2 ? "-scale-x-100" : ""}`} title={`${c.title} illustration`} />
          </div>
        )}
        {!hasPhotos && (
          <span className="absolute bottom-3 left-3 bg-ink/70 px-2 py-1 text-[10px] uppercase tracking-widest text-white/60">
            Illustration — vehicle photography to be uploaded
          </span>
        )}
        {count > 1 && (
          <>
            <button aria-label="Previous image" onClick={() => setI((i - 1 + count) % count)} className="absolute left-3 top-1/2 -translate-y-1/2 border border-white/20 bg-ink/60 p-2 hover:border-gold">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <button aria-label="Next image" onClick={() => setI((i + 1) % count)} className="absolute right-3 top-1/2 -translate-y-1/2 border border-white/20 bg-ink/60 p-2 hover:border-gold">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </>
        )}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-3">
        {Array.from({ length: Math.min(count, 8) }, (_, k) => (
          <button
            key={k}
            onClick={() => setI(k)}
            aria-label={`Show image ${k + 1}`}
            aria-current={i === k}
            className={`relative aspect-[16/10] overflow-hidden border transition ${i === k ? "border-gold" : "border-white/10 opacity-60 hover:opacity-100"}`}
          >
            {hasPhotos ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.images[k].url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className={`flex h-full items-end justify-center ${SCENES[k].bg}`}>
                <CarArt style={c.bodyStyle} accent={c.accent} className={`w-[90%] ${k % 2 ? "-scale-x-100" : ""}`} />
                <span className="absolute left-1 top-1 text-[8px] uppercase tracking-widest text-white/50">{SCENES[k].name}</span>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
