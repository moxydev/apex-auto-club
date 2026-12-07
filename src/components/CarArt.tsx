import type { BodyStyle } from "@/lib/types";

// Stylised side-profile vehicle illustrations used until real photography is uploaded.
// Cars face left. ViewBox 800×300, ground line at y≈244.

const BODY: Record<BodyStyle, { body: string; glass: string; pillar: number; front: [number, number]; rear: [number, number]; r: number }> = {
  coupe: {
    body: "M60,215 C60,195 75,185 110,180 L230,165 C280,125 340,100 420,98 C500,96 560,120 620,160 L700,172 C730,176 745,190 748,210 L750,228 C750,238 742,244 732,244 L672,244 A62,62 0 0 0 548,244 L252,244 A62,62 0 0 0 128,244 L78,244 C66,244 60,236 60,226 Z",
    glass: "M258,166 C302,132 352,112 420,110 C478,110 528,128 572,158 L556,163 L274,170 Z",
    pillar: 445,
    front: [190, 244],
    rear: [610, 244],
    r: 52,
  },
  hatch: {
    body: "M70,220 C70,200 85,188 120,184 L220,172 C262,130 302,106 372,103 L560,101 C602,102 632,124 652,166 L700,176 C724,182 735,198 735,215 L736,230 C736,240 728,244 718,244 L668,244 A60,60 0 0 0 548,244 L252,244 A60,60 0 0 0 132,244 L86,244 C76,244 70,236 70,228 Z",
    glass: "M246,170 C282,134 316,116 374,114 L556,113 C588,114 610,132 626,162 L262,172 Z",
    pillar: 440,
    front: [192, 244],
    rear: [608, 244],
    r: 50,
  },
  saloon: {
    body: "M60,215 C60,195 75,186 110,182 L225,170 C270,128 320,108 390,106 L500,106 C545,108 580,130 615,165 L705,172 C735,175 748,192 748,212 L750,228 C750,238 742,244 732,244 L670,244 A60,60 0 0 0 550,244 L250,244 A60,60 0 0 0 130,244 L78,244 C66,244 60,236 60,226 Z",
    glass: "M252,168 C292,132 334,118 392,117 L498,117 C536,119 564,138 590,165 L268,170 Z",
    pillar: 430,
    front: [190, 244],
    rear: [610, 244],
    r: 50,
  },
  suv: {
    body: "M60,202 C60,176 75,165 110,160 L200,150 C230,102 262,76 322,73 L640,70 C680,70 702,92 716,140 L735,160 C748,170 750,186 750,200 L750,228 C750,238 742,242 732,242 L676,242 A64,64 0 0 0 548,242 L254,242 A64,64 0 0 0 126,242 L76,242 C66,242 60,234 60,224 Z",
    glass: "M224,150 C250,108 276,86 326,84 L636,82 C664,82 682,100 692,140 L240,152 Z",
    pillar: 455,
    front: [190, 242],
    rear: [612, 242],
    r: 56,
  },
  supercar: {
    body: "M70,222 C70,205 80,196 105,192 L210,180 C260,136 320,112 390,110 C470,108 540,125 600,155 C650,180 700,190 730,200 C745,206 750,218 750,230 C750,240 742,244 732,244 L672,244 A60,60 0 0 0 552,244 L250,244 A60,60 0 0 0 130,244 L86,244 C76,244 70,236 70,228 Z",
    glass: "M236,178 C278,140 330,122 392,121 C452,120 506,134 552,156 L536,162 L252,180 Z",
    pillar: 420,
    front: [190, 244],
    rear: [612, 244],
    r: 50,
  },
};

function Wheel({ cx, cy, r, id }: { cx: number; cy: number; r: number; id: string }) {
  const spokes = Array.from({ length: 10 }, (_, i) => (i * 36 * Math.PI) / 180);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0b0b0b" />
      <circle cx={cx} cy={cy} r={r - 7} fill={`url(#rim-${id})`} />
      {spokes.map((a, i) => (
        <line
          key={i}
          x1={cx + Math.cos(a) * 9}
          y1={cy + Math.sin(a) * 9}
          x2={cx + Math.cos(a) * (r - 11)}
          y2={cy + Math.sin(a) * (r - 11)}
          stroke="#cfcfcf"
          strokeOpacity="0.55"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      ))}
      <circle cx={cx} cy={cy} r={r - 30} fill="none" stroke="#C9A45C" strokeOpacity="0.8" strokeWidth="3" />
      <circle cx={cx} cy={cy} r="8" fill="#1a1a1a" stroke="#C9A45C" strokeWidth="1.5" />
    </g>
  );
}

export function CarArt({
  style,
  accent = "#C9A45C",
  className = "",
  title,
}: {
  style: BodyStyle;
  accent?: string;
  className?: string;
  title?: string;
}) {
  const b = BODY[style] ?? BODY.coupe;
  const id = `${style}-${accent.replace("#", "")}`;
  return (
    <svg viewBox="0 0 800 300" className={className} role="img" aria-label={title ?? `${style} illustration`}>
      <defs>
        <linearGradient id={`paint-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={accent} stopOpacity="1" />
          <stop offset="0.55" stopColor={accent} stopOpacity="0.82" />
          <stop offset="1" stopColor="#050505" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`glass-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a3f46" />
          <stop offset="0.5" stopColor="#0e1013" />
          <stop offset="1" stopColor="#23272c" />
        </linearGradient>
        <radialGradient id={`rim-${id}`}>
          <stop offset="0" stopColor="#2a2a2a" />
          <stop offset="1" stopColor="#151515" />
        </radialGradient>
        <linearGradient id={`shine-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="405" cy="252" rx="370" ry="16" fill="#000" opacity="0.7" />
      <path d={b.body} fill={`url(#paint-${id})`} stroke="#000" strokeOpacity="0.5" />
      <path d={b.glass} fill={`url(#glass-${id})`} />
      <line x1={b.pillar} y1="100" x2={b.pillar - 6} y2="175" stroke="#000" strokeWidth="7" opacity="0.8" />
      {/* shoulder highlight */}
      <path d={`M120,190 Q400,170 720,190`} fill="none" stroke={`url(#shine-${id})`} strokeWidth="2.5" />
      {/* sill line */}
      <path d={`M${b.front[0] + 70},232 L${b.rear[0] - 70},232`} stroke="#000" strokeOpacity="0.5" strokeWidth="5" />
      {/* lights */}
      <path d="M72,200 L118,194 L112,204 L74,208 Z" fill="#fff" opacity="0.9" />
      <path d="M738,198 L708,194 L712,204 L742,206 Z" fill="#c1121f" opacity="0.95" />
      <Wheel cx={b.front[0]} cy={b.front[1]} r={b.r} id={id} />
      <Wheel cx={b.rear[0]} cy={b.rear[1]} r={b.r} id={id} />
    </svg>
  );
}
