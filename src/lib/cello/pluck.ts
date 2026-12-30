// A tiny bridge from the cello room's UI to its 3D cello: a right answer plucks a string, a stamp strums all four.
// Client-only, no imports, safe to call anywhere (does nothing on the server).

export const PLUCK_EVENT = "cello-pluck";

export type PluckDetail = { s: number | "all"; sound: boolean };

/** string: 0 = C (lowest) … 3 = A; omit for a random one; "all" strums. sound: also play it (only from a tap). */
export function pluck(string?: number | "all", sound = false) {
  if (typeof window === "undefined") return;
  const detail: PluckDetail = { s: string ?? Math.floor(Math.random() * 4), sound };
  window.dispatchEvent(new CustomEvent(PLUCK_EVENT, { detail }));
}
