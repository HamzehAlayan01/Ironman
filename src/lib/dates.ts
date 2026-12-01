// Dates are plain "YYYY-MM-DD" strings everywhere. All math happens in UTC so
// there are no daylight-saving surprises; "today" is resolved in Amman time.

export type ISODate = string;

export const TZ = "Asia/Amman";
export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export function todayISO(tz: string = TZ): ISODate {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function toDate(d: ISODate): Date {
  return new Date(`${d}T00:00:00Z`);
}

export function iso(dt: Date): ISODate {
  return dt.toISOString().slice(0, 10);
}

export function addDays(d: ISODate, n: number): ISODate {
  const x = toDate(d);
  x.setUTCDate(x.getUTCDate() + n);
  return iso(x);
}

/** a − b in whole days */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toDate(a).getTime() - toDate(b).getTime()) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday */
export function dow(d: ISODate): number {
  return toDate(d).getUTCDay();
}

export function dateRange(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** "Tue 1 Dec" */
export function fmtDay(d: ISODate): string {
  const x = toDate(d);
  return `${DOW[x.getUTCDay()]} ${x.getUTCDate()} ${MON[x.getUTCMonth()]}`;
}

/** "1 Dec" */
export function fmtShort(d: ISODate): string {
  const x = toDate(d);
  return `${x.getUTCDate()} ${MON[x.getUTCMonth()]}`;
}

export function isISODate(s: unknown): s is ISODate {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDate(s).getTime());
}

/** seconds → "1:05:00" or "7:30" */
export function fmtDuration(totalSeconds: number, alwaysHours = false): string {
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 || alwaysHours ? String(m).padStart(2, "0") : String(m);
  const base = `${mm}:${String(sec).padStart(2, "0")}`;
  return h > 0 || alwaysHours ? `${h}:${base}` : base;
}

/** "1:05:00", "65:00" or "65" (minutes) → seconds; null if it can't be read */
export function parseDuration(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const parts = t.split(":").map((p) => Number(p));
  if (parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
  if (parts.length === 1) return Math.round(parts[0] * 60);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}
