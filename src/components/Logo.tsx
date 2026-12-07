import Link from "next/link";

/** The APEX mark: a chevron describing a racing line through a corner apex. */
export function ApexMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="apex-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2C68C" />
          <stop offset="0.55" stopColor="#C9A45C" />
          <stop offset="1" stopColor="#9C7D3F" />
        </linearGradient>
      </defs>
      <path d="M24 4 L44 42 H35.5 L24 19.5 L12.5 42 H4 Z" fill="url(#apex-g)" />
      <path d="M15.5 34 H32.5 L30 29.5 H18 Z" fill="#080808" />
      <path d="M24 4 L26.2 8.2 L9 42 H4 Z" fill="#fff" opacity="0.18" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="APEX AUTO CLUB — home">
      <ApexMark className="h-9 w-9 transition-transform duration-500 group-hover:-translate-y-0.5" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-2xl font-bold tracking-[0.28em] text-white">APEX</span>
          <span className="mt-0.5 font-display text-[0.62rem] font-semibold tracking-[0.52em] text-gold">AUTO CLUB</span>
        </span>
      )}
    </Link>
  );
}
