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

export const PHASE_COLOR: Record<string, string> = {
  "Half week": "#f0a43a",
  Recovery: "#5fb4ff",
  "Base build": "#3ddc84",
  Ramadan: "#a78bfa",
  Peak: "#ef4565",
  Taper: "#2dd4bf",
  "RACE DAY": "#facc15",
  "Summer cut": "#ff8a4c",
};
