// A tiny bridge from the cello room's UI to its 3D strings: a right answer plucks a string, a stamp strums all four.
// Client-only, no imports, safe to call anywhere (does nothing on the server).

export const PLUCK_EVENT = "cello-pluck";

/** string: 0 = C (lowest) … 3 = A; omit for a random one; "all" strums. */
export function pluck(string?: number | "all") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PLUCK_EVENT, { detail: string ?? Math.floor(Math.random() * 4) }));
}
