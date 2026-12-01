export function scoreColor(score: number | null | undefined): string {
  if (score == null) return "#1c2433";
  if (score >= 9) return "#2dd4bf";
  if (score >= 7) return "#22c55e";
  if (score >= 5) return "#f59e0b";
  return "#f43f5e";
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
  if (delta == null) return "#8a94a8";
  if (delta <= 0) return "#22c55e";
  if (delta <= 0.7) return "#f59e0b";
  return "#f43f5e";
}

export const PHASE_COLOR: Record<string, string> = {
  "Half week": "#f59e0b",
  Recovery: "#38bdf8",
  "Base build": "#22c55e",
  Ramadan: "#a78bfa",
  Peak: "#f43f5e",
  Taper: "#2dd4bf",
  "RACE DAY": "#facc15",
  "Summer cut": "#fb923c",
};
