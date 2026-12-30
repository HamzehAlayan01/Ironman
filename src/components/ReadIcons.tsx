// Monoline icons for the reading room (white-nights palette). Stroke = currentColor; a few carry tiny CSS animations
// (.ri-*), all off under reduced motion. Original drawings — no icon set copied.

type P = { className?: string };
const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function IBook({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.5V5c-3.5-.4-6.5 0-8.5 1.5Z" />
      <path d="M12 6.5v13" />
      <path className="ri-page" d="M12 6.5c1.6-1.2 3.6-1.6 6-1.6" />
    </svg>
  );
}

export function IHeadphones({ className = "size-4", playing = false }: P & { playing?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="14" width="4" height="6" rx="1.5" />
      <rect x="17" y="14" width="4" height="6" rx="1.5" />
      {playing && (
        <g className="ri-wave">
          <path d="M10 16v2" />
          <path d="M12 15v4" />
          <path d="M14 16v2" />
        </g>
      )}
    </svg>
  );
}

export function IQuote({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <path d="M5 17c2.5-.4 4-2 4-5V7H5v5h3" />
      <path d="M14 17c2.5-.4 4-2 4-5V7h-4v5h3" />
    </svg>
  );
}

export function ILamp({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <path d="M12 2v2" />
      <path d="M8 6h8l-1 9H9L8 6Z" />
      <path d="M10 15v3h4v-3" />
      <path d="M12 18v4" />
      <circle className="ri-flame" cx="12" cy="10.5" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IBulb({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3Z" />
      <g className="ri-rays">
        <path d="M12 0.8v.9M4.2 4.2l.7.7M19.8 4.2l-.7.7" />
      </g>
    </svg>
  );
}

export function ICalendar({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
      <circle cx="12" cy="15" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IFeather({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <path d="M20 4c-6 0-11 4-12 11l-3 5" />
      <path d="M20 4c0 6-4 11-11 12" />
      <path d="M8 15l5-5" />
    </svg>
  );
}

export function IOwl({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base} aria-hidden>
      <path d="M6 5l2 2h8l2-2v9a6 6 0 0 1-12 0V5Z" />
      <circle cx="9.5" cy="11" r="1.8" />
      <circle cx="14.5" cy="11" r="1.8" />
      <path d="M11.3 14h1.4l-.7 1-.7-1Z" />
    </svg>
  );
}

/** A small label with an icon: the room's section headers. */
export function RLabel({ icon, children, className = "" }: { icon: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`r-label flex items-center gap-1.5 ${className}`}>
      <span className="text-lamp">{icon}</span>
      {children}
    </div>
  );
}
