// Secret Santa (15 Dec 2026, for his friends): pure rules, tested in tests/santa.test.ts.

export const SANTA_NAMES = [
  "Shehab", "Omar", "Hamzeh", "Ibi", "Zaid", "Ali", "Yahya",
  "Salma", "Layan", "Mylo", "Seif", "Abu Sitteh", "Jury",
];

export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * The draw: one single loop through everyone (Sattolo's shuffle), so nobody gets themselves and no two people
 * simply swap — A → B → C → … → A. `rnd` returns [0, 1).
 */
export function draw(names: string[], rnd: () => number = Math.random): Record<string, string> {
  const a = [...names];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * i); // j < i: that is what makes it one cycle
    [a[i], a[j]] = [a[j], a[i]];
  }
  const out: Record<string, string> = {};
  a.forEach((n, i) => (out[n] = a[(i + 1) % a.length]));
  return out;
}

export const MAX_ITEMS = 12;

/** Wishlist from the phone: trimmed, no blanks, at most 12 lines of 160 characters. */
export function cleanWishlist(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
}

export const validPin = (pin: unknown) => typeof pin === "string" && /^\d{4}$/.test(pin);

/** A phone's session key after the PIN: 32 random bytes as base64url (43 characters). */
export const validToken = (t: unknown) => typeof t === "string" && /^[A-Za-z0-9_-]{43}$/.test(t);
