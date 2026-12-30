import type { OwlGear, OwlMood } from "@/lib/readPlan";

/**
 * The reading room's owl — an original character (no likeness of any existing one). It perches on a small stack of
 * books, blinks now and then, and wears what the 2027 list has earned it: glasses, a scarf, a red ribbon, a gold sun,
 * an ushanka, a lantern, a gold quill. Its eyes follow the day: proud, happy, calm or sleepy.
 */
export function Owl({ mood = "calm", gear = [], className = "h-36 w-28" }: { mood?: OwlMood; gear?: OwlGear[]; className?: string }) {
  const has = (g: OwlGear) => gear.includes(g);
  const body = "#2f5b45";
  const eye = (cx: number) => (
    <g className="owl-eye">
      <circle cx={cx} cy={60} r={12.5} fill="#f4efe4" />
      <circle cx={cx + (mood === "sleepy" ? 0 : 1)} cy={61} r={8.5} fill="#c9922e" />
      <circle cx={cx + (mood === "sleepy" ? 0 : 1.5)} cy={61.5} r={4.6} fill="#191612" />
      <circle cx={cx + 3.4} cy={57.6} r={1.7} fill="#fff" />
      {mood === "sleepy" && <path d={`M${cx - 13.5} 60 A13.5 13.5 0 0 1 ${cx + 13.5} 60 Z`} fill={body} />}
      {mood === "sleepy" && <path d={`M${cx - 12} 60 H${cx + 12}`} stroke="#191612" strokeWidth="1.4" strokeLinecap="round" />}
      {mood === "happy" && <path d={`M${cx - 13.5} 64 Q${cx} 58 ${cx + 13.5} 64 V74 H${cx - 13.5} Z`} fill={body} />}
    </g>
  );
  return (
    <svg viewBox="0 0 120 150" className={className} role="img" aria-label={`the owl, ${mood}`}>
      <defs>
        <radialGradient id="owl-body" cx="50%" cy="38%" r="65%">
          <stop offset="0" stopColor="#4f7d63" />
          <stop offset="1" stopColor={body} />
        </radialGradient>
        <radialGradient id="owl-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffe3b0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f2b45c" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* the perch: three books */}
      <g>
        <rect x="22" y="128" width="78" height="12" rx="1.5" fill="#3e4a4c" />
        <rect x="22" y="128" width="78" height="2" fill="#b08a3a" opacity="0.5" />
        <rect x="16" y="117" width="84" height="11" rx="1.5" fill="#5e1e17" />
        <rect x="90" y="117" width="10" height="11" fill="#efe8da" opacity="0.18" />
        <rect x="28" y="140" width="70" height="8" rx="1.5" fill="#cfc6b4" opacity="0.85" />
        {has("ribbon") && <path d="M84 117 V146 l-3 -4 l-3 4 V117 Z" fill="#8e3b2c" />}
      </g>

      <g className="owl-bob">
        {/* ear tufts */}
        {!has("ushanka") && (
          <g fill={body}>
            <path d="M33 34 L38 16 L48 32 Z" />
            <path d="M87 34 L82 16 L72 32 Z" />
          </g>
        )}
        {/* body and wings */}
        <path d="M60 24 C86 24 96 46 95 74 C94 102 82 118 60 118 C38 118 26 102 25 74 C24 46 34 24 60 24 Z" fill="url(#owl-body)" />
        <path d="M27 70 C20 84 24 104 38 113 C34 98 33 84 35 72 Z" fill="#1f3d2e" />
        <path d="M93 70 C100 84 96 104 82 113 C86 98 87 84 85 72 Z" fill="#1f3d2e" />
        {/* belly with a few feather marks */}
        <ellipse cx="60" cy="96" rx="20" ry="19" fill="#cfc6b4" opacity="0.16" />
        <g stroke="#efe8da" strokeOpacity="0.28" strokeWidth="1.2" fill="none" strokeLinecap="round">
          <path d="M50 90 l3 3 l3 -3" />
          <path d="M64 90 l3 3 l3 -3" />
          <path d="M57 99 l3 3 l3 -3" />
          <path d="M48 104 l3 3 l3 -3" />
          <path d="M66 104 l3 3 l3 -3" />
        </g>
        {/* feet */}
        <g fill="#b08a3a">
          <path d="M48 116 l-3 3 h10 l-3 -3 Z" />
          <path d="M72 116 l-3 3 h10 l-3 -3 Z" />
        </g>
        {/* facial disc, eyes, beak */}
        <ellipse cx="60" cy="61" rx="30" ry="21" fill="#1f3d2e" opacity="0.5" />
        {eye(46)}
        {eye(74)}
        <path d="M56 70 L64 70 L60 78 Z" fill="#b08a3a" />
        {mood === "proud" && (
          <g fill="#b08a3a">
            <path d="M98 36 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 l4 -1.6 Z" />
            <path d="M18 44 l1 2.6 l2.6 1 l-2.6 1 l-1 2.6 l-1 -2.6 l-2.6 -1 l2.6 -1 Z" opacity="0.7" />
          </g>
        )}

        {/* earned gear */}
        {has("glasses") && (
          <g fill="none" stroke="#b08a3a" strokeWidth="1.6">
            <circle cx="46" cy="60" r="14.5" />
            <circle cx="74" cy="60" r="14.5" />
            <path d="M60.5 58 Q60 55 59.5 58" />
          </g>
        )}
        {has("scarf") && (
          <g>
            <path d="M33 84 C45 92 75 92 87 84 L88 91 C76 99 44 99 32 91 Z" fill="#cfc6b4" />
            <path d="M76 92 L84 118 L76 116 L70 94 Z" fill="#a99f8a" />
          </g>
        )}
        {has("sun") && (
          <g transform="translate(60 102)">
            <circle r="4.2" fill="#b08a3a" />
            <g stroke="#b08a3a" strokeWidth="1.2" strokeLinecap="round">
              <path d="M0 -7 V-5.5 M0 5.5 V7 M-7 0 H-5.5 M5.5 0 H7 M-5 -5 l1 1 M4 4 l1 1 M-5 5 l1 -1 M4 -4 l1 -1" />
            </g>
          </g>
        )}
        {has("ushanka") && (
          <g>
            <path d="M30 40 C32 18 88 18 90 40 Z" fill="#5a4636" />
            <rect x="28" y="36" width="64" height="8" rx="4" fill="#d8c7a8" />
            <path d="M28 40 C22 46 22 58 28 64 L34 62 L34 42 Z" fill="#d8c7a8" />
            <path d="M92 40 C98 46 98 58 92 64 L86 62 L86 42 Z" fill="#d8c7a8" />
          </g>
        )}
        {has("quill") && (
          <g>
            <path d="M24 96 C14 80 12 62 18 50 C22 64 26 80 28 94 Z" fill="#b08a3a" />
            <path d="M18 52 L27 96" stroke="#a98945" strokeWidth="0.9" />
          </g>
        )}
      </g>

      {has("lantern") && (
        <g>
          <circle cx="108" cy="104" r="12" fill="url(#owl-glow)" />
          <path d="M108 88 V92" stroke="#0c0e1b" strokeWidth="1.2" />
          <rect x="103" y="92" width="10" height="14" rx="2" fill="#0c0e1b" />
          <rect x="105" y="94.5" width="6" height="9" rx="1" fill="#f2b45c" />
          <rect x="102" y="106" width="12" height="2.5" rx="1" fill="#0c0e1b" />
        </g>
      )}
    </svg>
  );
}
