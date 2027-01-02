/**
 * The life room's pictures (2 Jan 2027, his ask): "upload a picture (or pictures) so each day has a snapshot I can look
 * at the end of each week / month / year". Pictures belong to a date, not to the written entry, so a day can have
 * pictures with no words (and deleting the words keeps them). One picture per day is its cover — the one he starred,
 * else the first. Pure (tested in tests/lifePhotos.test.ts).
 */
import { addDays, dow, type ISODate } from "./dates.ts";

export type LifePhoto = { id: string; date: ISODate; url: string; thumb: string; caption: string | null; cover: boolean; created: string };

/** Pictures by day, oldest first within a day. */
export function byDay(photos: LifePhoto[]): Map<ISODate, LifePhoto[]> {
  const out = new Map<ISODate, LifePhoto[]>();
  for (const p of [...photos].sort((a, b) => a.date.localeCompare(b.date) || a.created.localeCompare(b.created))) {
    const l = out.get(p.date);
    if (l) l.push(p);
    else out.set(p.date, [p]);
  }
  return out;
}

/** The day's picture: the starred one, else the first. */
export const coverOf = (day: LifePhoto[]): LifePhoto | null => day.find((p) => p.cover) ?? day[0] ?? null;

/** Every picture in a range, cover first within each day — the order the viewer steps through. */
export function reel(photos: LifePhoto[], from: ISODate, to: ISODate): LifePhoto[] {
  const out: LifePhoto[] = [];
  for (const [d, list] of byDay(photos)) {
    if (d < from || d > to) continue;
    const c = coverOf(list)!;
    out.push(c, ...list.filter((p) => p !== c));
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const isMonth = (m: unknown): m is string => typeof m === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
export const monthOf = (d: ISODate) => d.slice(0, 7);
export const firstOf = (m: string): ISODate => `${m}-01`;
export function lastOf(m: string): ISODate {
  const [y, mo] = m.split("-").map(Number);
  return `${m}-${pad(new Date(Date.UTC(y, mo, 0)).getUTCDate())}`;
}
export function shiftMonth(m: string, k: number): string {
  const [y, mo] = m.split("-").map(Number);
  const t = y * 12 + (mo - 1) + k;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
}

/** A month as weeks that run Sat → Fri (like every room): rows of 7, null outside the month. */
export function monthWeeks(m: string): (ISODate | null)[][] {
  const first = firstOf(m);
  const last = lastOf(m);
  const lead = (dow(first) + 1) % 7; // Saturday = 0
  const rows: (ISODate | null)[][] = [];
  let row: (ISODate | null)[] = Array(lead).fill(null);
  for (let d = first; d <= last; d = addDays(d, 1)) {
    row.push(d);
    if (row.length === 7) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length) rows.push([...row, ...Array(7 - row.length).fill(null)]);
  return rows;
}
export const WEEKDAYS = ["sat", "sun", "mon", "tue", "wed", "thu", "fri"];

/** How many days in a range have at least one picture. */
export function daysWithPictures(photos: LifePhoto[], from: ISODate, to: ISODate): number {
  return new Set(photos.filter((p) => p.date >= from && p.date <= to).map((p) => p.date)).size;
}
