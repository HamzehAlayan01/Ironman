// Home to-do lists (31 Dec, his ask): a WEEKLY list (the important one) and a DAILY list, both pulled from his goals in
// every room — and not locked: he can tick, rename, change a target, remove (just this time or always) and add his own.
// Pure rules here (tested in tests/todos.test.ts); the room readings live in todoData.ts, writes in app/todoActions.ts.
import { addDays, dow, type ISODate } from "./dates.ts";

export type Scope = "day" | "week";
export type Room = "42k" | "mind" | "read" | "cello" | "life" | "money" | "2027" | "line" | "mine";

export const ROOM_HUE: Record<Room, string> = {
  "42k": "#3ddc84",
  mind: "#a78bfa",
  read: "#5fae84",
  cello: "#c9a35b",
  life: "#d0574a",
  money: "#d9773d",
  "2027": "#d8b46a",
  line: "#9aa3ad",
  mine: "#e8ecf1",
};

/** One item worked out from a room. `target` null = a plain check; `limit` = keep under target (money). */
export type Auto = {
  key: string;
  room: Room;
  title: string;
  /** a short note after the title: "mon 4 · wed 8 · fri 20 km" */
  note?: string;
  value: number;
  target: number | null;
  unit?: string;
  limit?: boolean;
  href?: string;
  /** done by the numbers (a check uses this alone) */
  done: boolean;
};

/** A stored row: an override of an auto item (key set) or one of his own (key null). period null = always. */
export type Row = { id: string; scope: Scope; key: string | null; period: ISODate | null; title: string | null; target: number | null; hidden: boolean; sort: number };
export type Tick = { scope: Scope; period: ISODate; item: string; done: boolean };

export type Item = {
  /** what ticks and edits point at: the auto key, or `own:<row id>` */
  id: string;
  room: Room;
  title: string;
  note?: string;
  value: number;
  target: number | null;
  unit?: string;
  limit?: boolean;
  href?: string;
  done: boolean;
  /** he ticked/unticked it by hand this time */
  manual: boolean;
  own: boolean;
  /** his own item that only lives this day/week */
  once: boolean;
  renamed: boolean;
  sort: number;
};

/** Weeks run Sat → Fri, like 42k: the Saturday that starts the week holding `d`. */
export const weekStart = (d: ISODate): ISODate => addDays(d, -((dow(d) + 1) % 7));
export const periodOf = (scope: Scope, today: ISODate): ISODate => (scope === "week" ? weekStart(today) : today);
export const ownId = (rowId: string) => `own:${rowId}`;

/** Done by the numbers: a check uses `done`; a count is done at its target (or when the room says so, e.g. a storm-day sit); a limit only once the period is over. */
export function measuredDone(a: { value: number; target: number | null; limit?: boolean; done: boolean }, over: boolean): boolean {
  if (a.target == null) return a.done;
  if (a.limit) return over && a.value <= a.target;
  return a.done || a.value >= a.target;
}

/**
 * The list as he sees it: auto items with his standing edits (title, target), minus anything removed always or for
 * this period, plus his own items (repeating ones every period, one-offs only in theirs), with ticks applied.
 */
export function resolve(scope: Scope, period: ISODate, auto: Auto[], rows: Row[], ticks: Tick[], over = false): { items: Item[]; hidden: { id: string; title: string; always: boolean }[] } {
  const mine = rows.filter((r) => r.scope === scope);
  const tick = new Map(ticks.filter((t) => t.scope === scope && t.period === period).map((t) => [t.item, t.done]));
  const standing = new Map(mine.filter((r) => r.key && r.period == null).map((r) => [r.key!, r]));
  const hiddenNow = new Set(mine.filter((r) => r.key && r.hidden && (r.period == null || r.period === period)).map((r) => r.key!));
  const items: Item[] = [];
  const hidden: { id: string; title: string; always: boolean }[] = [];

  auto.forEach((a, i) => {
    const s = standing.get(a.key);
    const title = s?.title?.trim() || a.title;
    if (hiddenNow.has(a.key)) {
      hidden.push({ id: a.key, title, always: !!s?.hidden });
      return;
    }
    const target = a.target != null && s?.target != null && s.target > 0 ? s.target : a.target;
    const byNumbers = measuredDone({ ...a, target }, over);
    const t = tick.get(a.key);
    items.push({
      id: a.key,
      room: a.room,
      title,
      note: a.note,
      value: a.value,
      target,
      unit: a.unit,
      limit: a.limit,
      href: a.href,
      done: t ?? byNumbers,
      manual: t != null,
      own: false,
      once: false,
      renamed: !!s?.title?.trim(),
      sort: s?.sort || i,
    });
  });

  mine
    .filter((r) => !r.key && (r.period == null || r.period === period))
    .forEach((r, i) => {
      const id = ownId(r.id);
      if (hiddenNow.has(id)) {
        hidden.push({ id, title: r.title ?? "", always: false });
        return;
      }
      const t = tick.get(id);
      items.push({
        id,
        room: "mine",
        title: r.title ?? "",
        value: 0,
        target: null,
        done: !!t,
        manual: t != null,
        own: true,
        once: r.period != null,
        renamed: false,
        sort: r.sort || 1000 + i,
      });
    });

  return { items, hidden };
}

/** How far along a list is: done items / items. */
export function tally(items: Item[]) {
  const done = items.filter((i) => i.done).length;
  return { done, total: items.length, frac: items.length ? done / items.length : 0 };
}
