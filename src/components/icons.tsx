import type { ReactNode, SVGProps } from "react";

/** Minimal monoline icons (1.6 px stroke, currentColor). */
function Svg({ children, size = 18, ...p }: { children: ReactNode; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...p}
    >
      {children}
    </svg>
  );
}

export const IconLift = (p: { size?: number }) => (
  <Svg {...p}>
    <path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
  </Svg>
);
export const IconRun = (p: { size?: number }) => (
  <Svg {...p}>
    <path d="M4 19c4 0 5-3 7-7s4-6 9-6M14 19h6" />
    <circle cx="20" cy="6" r="1" />
  </Svg>
);
export const IconEat = (p: { size?: number }) => (
  <Svg {...p}>
    <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7v3h3" />
  </Svg>
);
export const IconFlame = (p: { size?: number }) => (
  <Svg {...p}>
    <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .5 2 1.5 2.5 2.5 2.5 0-2.5-1-4.5 0-7.5z" />
  </Svg>
);
export const IconCheck = (p: { size?: number }) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);
export const IconLock = (p: { size?: number }) => (
  <Svg {...p}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);
export const IconArrow = (p: { size?: number }) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);
export const IconMoon = (p: { size?: number }) => (
  <Svg {...p}>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
  </Svg>
);
