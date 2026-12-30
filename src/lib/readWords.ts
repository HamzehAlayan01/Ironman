// The giant halftone word behind the reading room (his ask, 30 Dec: "intellect"-related, one a day). He picks 7–10 of
// these; until then the room goes through all of them. The English word sits under the Arabic. Pure, no imports.

export const READ_WORDS = [
  { ar: "عقل", en: "mind" },
  { ar: "فكر", en: "thought" },
  { ar: "حكمة", en: "wisdom" },
  { ar: "معرفة", en: "knowledge" },
  { ar: "علم", en: "learning" },
  { ar: "فهم", en: "understanding" },
  { ar: "بصيرة", en: "insight" },
  { ar: "تأمّل", en: "contemplation" },
  { ar: "تفكّر", en: "reflection" },
  { ar: "وعي", en: "awareness" },
  { ar: "إدراك", en: "perception" },
  { ar: "فطنة", en: "sharpness" },
  { ar: "رُشد", en: "sound judgement" },
  { ar: "نُهى", en: "intellect" },
  { ar: "لُبّ", en: "the core of the mind" },
  { ar: "ذكاء", en: "intelligence" },
  { ar: "تدبّر", en: "deep reflection" },
  { ar: "يقين", en: "certainty" },
  { ar: "فضول", en: "curiosity" },
  { ar: "بيان", en: "clarity of speech" },
  { ar: "خيال", en: "imagination" },
] as const;

/** His picks (30 Dec), by Arabic word. Empty = all of them. */
export const PICKED: string[] = ["عقل", "بصيرة", "فضول", "وعي", "إدراك", "نُهى", "تفكّر", "تأمّل"];

/** One word a day (Asia/Amman date string), the same all day, going round the list in order. */
export function wordFor(date: string) {
  const pool = PICKED.length ? READ_WORDS.filter((w) => PICKED.includes(w.ar)) : [...READ_WORDS];
  const days = Math.floor(Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) / 86_400_000);
  return pool[((days % pool.length) + pool.length) % pool.length];
}

/** Western digits → Arabic-Indic (٢٠٢٧). */
export const arabicDigits = (n: number | string) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
