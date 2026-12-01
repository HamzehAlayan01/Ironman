export function scoreColor(score: number | null | undefined): string {
  if (score == null) return "rgba(255,255,255,0.06)";
  if (score >= 9) return "#2dd4bf";
  if (score >= 7) return "#3ddc84";
  if (score >= 5) return "#f0a43a";
  return "#ef4565";
}

export function scoreLabel(score: number | null | undefined): string {
  if (score == null) return "Not logged";
  if (score >= 9) return "Perfect";
  if (score >= 7) return "Green";
  if (score >= 5) return "Meh";
  return "Rough";
}

/** weight vs target: negative = ahead */
export function deltaColor(delta: number | null): string {
  if (delta == null) return "#7c8693";
  if (delta <= 0) return "#3ddc84";
  if (delta <= 0.7) return "#f0a43a";
  return "#ef4565";
}

/** Phases stay monochrome — colour is reserved for scores and status. */
export const PHASE_COLOR: Record<string, string> = {
  "Half week": "#9aa3ad",
  Recovery: "#9aa3ad",
  "Base build": "#9aa3ad",
  Ramadan: "#9aa3ad",
  Peak: "#e8ecf0",
  Taper: "#9aa3ad",
  "RACE DAY": "#e8ecf0",
  "Summer cut": "#9aa3ad",
};
