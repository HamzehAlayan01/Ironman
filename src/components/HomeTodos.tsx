"use client";

// Home: this week's list (the important one) and today's, both pulled from every room's goals — and his to change:
// tick, rename, change a target, take off (this time or always), put back, add his own (repeating or one-off).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addTodo, editTodo, removeTodo, restoreTodo, tickTodo } from "@/app/todoActions";
import { saveDay, setSit } from "@/app/actions";
import { learnBar } from "@/app/cello/actions";
import { toggleMilestone } from "@/app/2027/actions";
import { logEpisode, logReading, undoToday } from "@/app/read/actions";
import { ROOM_HUE, type Act, type Item, type Room, type Scope } from "@/lib/todos";
import type { DayPatch } from "@/lib/types";

/** A tick on home writes to the item's room (1 Jan 2027: "synced both ways, for all"). */
async function perform(act: Act, done: boolean, n?: number): Promise<{ ok: boolean; error?: string }> {
  switch (act.kind) {
    case "day":
      return saveDay(act.date, Object.fromEntries(act.fields.map((f) => [f, done])) as DayPatch);
    case "num":
      return saveDay(act.date, { [act.field]: n ?? null } as DayPatch);
    case "sit":
      return setSit(act.date, done ? 30 : 0);
    case "bach":
      return learnBar(act.piece, act.bar, done);
    case "ms":
      return toggleMilestone(act.id, done);
    case "read":
      if (!done) return undoToday(act.bookId);
      return act.amount > 0 ? logReading(act.bookId, { pages: act.amount }) : { ok: true };
    case "ep":
      return done ? logEpisode(act.id, act.minutes) : { ok: true };
  }
}

type List = { scope: Scope; period: string; items: Item[]; hidden: { id: string; title: string; always: boolean }[] };
const ROOM_NAME: Record<Room, string> = { "42k": "42k", mind: "mind", read: "read", cello: "cello", life: "life", money: "money", "2027": "2027", line: "private", mine: "yours" };
const ORDER: Room[] = ["42k", "mind", "read", "cello", "life", "money", "2027", "line", "mine"];

function fmt(n: number) {
  return Math.round(n).toLocaleString("en");
}

export function HomeTodos({ week, day, weekLabel, dayLabel, demo, missing }: { week: List; day: List; weekLabel: string; dayLabel: string; demo: boolean; missing: boolean }) {
  return (
    <section className="grid grid-cols-1 gap-3 md:gap-4 lg:grid-cols-12">
      <TodoList list={week} title="this week" sub={weekLabel} className="lg:col-span-7" columns demo={demo} missing={missing} />
      <TodoList list={day} title="today" sub={dayLabel} className="lg:col-span-5" demo={demo} missing={missing} />
    </section>
  );
}

function TodoList({ list, title, sub, className = "", columns = false, demo, missing }: { list: List; title: string; sub: string; className?: string; columns?: boolean; demo: boolean; missing: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [items, setItems] = useState(list.items);
  const [seen, setSeen] = useState(list.items);
  const [note, setNote] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  if (seen !== list.items) {
    // the server sent a fresh list (after a save or a revalidate)
    setSeen(list.items);
    setItems(list.items);
  }

  const save = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) {
        setNote(r.error ?? "Didn't save");
        if (!demo) setItems(list.items);
      } else {
        setNote(null);
        after?.();
        router.refresh();
      }
    });

  const [ask, setAsk] = useState<string | null>(null);
  const buzz = () => typeof navigator !== "undefined" && "vibrate" in navigator && navigator.vibrate?.(8);
  const tick = (it: Item) => {
    // a count or something the room has to ask for: the box opens the room
    if (!it.own && (!it.act || (it.act.kind === "ep" && it.done))) {
      if (it.href) router.push(it.href);
      return;
    }
    // a number (steps, protein, km): ask for it right here
    if (it.act?.kind === "num") {
      setAsk(ask === it.id ? null : it.id);
      return;
    }
    const done = !it.done;
    setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, done, manual: true, value: it.act?.kind === "read" || it.act?.kind === "ep" ? (done ? (it.target ?? x.value) : 0) : x.value } : x)));
    buzz();
    save(() => (it.own ? tickTodo(list.scope, list.period, it.id, done) : perform(it.act!, done)));
  };
  const setNumber = (it: Item, n: number | null) => {
    if (it.act?.kind !== "num") return;
    const act = it.act;
    setAsk(null);
    setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, value: n ?? 0, done: act.field === "run_km" ? (n ?? 0) >= act.suggest * 0.8 : x.target != null && (n ?? 0) >= x.target } : x)));
    buzz();
    save(() => perform(act, true, n ?? undefined));
  };

  const done = items.filter((i) => i.done).length;
  const groups = ORDER.map((room) => ({ room, rows: items.filter((i) => i.room === room) })).filter((g) => g.rows.length);
  const unit = list.scope === "week" ? "week" : "day";

  return (
    <div className={`td-panel h-rise ${className}`} style={{ ["--i" as string]: list.scope === "week" ? 0 : 1 }}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="display text-[2.6rem] text-white md:text-6xl">
            {title}
            <span className="text-mute">.</span>
          </h2>
          <p className="mt-2 font-mono text-[11px] text-mute">{sub}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-extrabold tabular-nums tracking-tight text-white md:text-4xl">
            {done}
            <span className="text-mute">/{items.length}</span>
          </p>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-mute">done</p>
        </div>
      </div>
      <div className="td-bar mt-4">
        <span style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} />
      </div>

      {missing && <p className="mt-4 font-mono text-[11px] text-[#ffb36b]">Run the new SQL (todos, todo_ticks) to save ticks and edits.</p>}

      <div className={`mt-5 ${columns ? "td-cols" : ""}`}>
        {groups.map((g) => (
          <div key={g.room} className="td-group">
            <p className="td-room">
              <span className="size-1.5 rounded-full" style={{ background: ROOM_HUE[g.room], boxShadow: `0 0 8px ${ROOM_HUE[g.room]}` }} />
              {ROOM_NAME[g.room]}
              <span className="text-mute/70">
                {g.rows.filter((r) => r.done).length}/{g.rows.length}
              </span>
            </p>
            <ul>
              {g.rows.map((it) => (
                <Row
                  key={it.id}
                  it={it}
                  open={open === it.id}
                  onOpen={() => setOpen(open === it.id ? null : it.id)}
                  onTick={() => tick(it)}
                  asking={ask === it.id}
                  onNumber={(n) => setNumber(it, n)}
                  onEdit={(t, n) => {
                    setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, title: t || x.title, target: n ?? x.target } : x)));
                    save(() => editTodo(list.scope, it.id, t, n), () => setOpen(null));
                  }}
                  onRemove={(always) => {
                    setItems((xs) => xs.filter((x) => x.id !== it.id));
                    setOpen(null);
                    save(() => removeTodo(list.scope, it.id, list.period, always));
                  }}
                  unit={unit}
                  pending={pending}
                />
              ))}
            </ul>
          </div>
        ))}
        {!items.length && <p className="font-mono text-xs text-mute">Nothing on the list. Add something below.</p>}
      </div>

      <AddRow
        unit={unit}
        pending={pending}
        onAdd={(t, repeat) => {
          const tmp: Item = { id: `own:tmp-${Date.now()}`, room: "mine", title: t, value: 0, target: null, done: false, manual: false, own: true, once: !repeat, renamed: false, sort: 0 };
          setItems((xs) => [...xs, tmp]);
          save(() => addTodo(list.scope, t, list.period, repeat));
        }}
      />

      {list.hidden.length > 0 && (
        <div className="mt-4">
          <button type="button" className="font-mono text-[11px] text-mute transition hover:text-white" onClick={() => setShowHidden(!showHidden)}>
            {list.hidden.length} taken off · {showHidden ? "hide" : "show"}
          </button>
          {showHidden && (
            <ul className="mt-2 space-y-1">
              {list.hidden.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 font-mono text-[11.5px] text-mute">
                  <span className="truncate line-through decoration-white/20">
                    {h.title} <span className="no-underline">· {h.always ? "always" : `this ${unit}`}</span>
                  </span>
                  <button type="button" disabled={pending} className="shrink-0 text-white/70 transition hover:text-white" onClick={() => save(() => restoreTodo(list.scope, h.id, list.period))}>
                    put back
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {note && <p className="mt-3 font-mono text-[11px] text-[#ffb36b]">{note}</p>}
    </div>
  );
}

function Row({
  it,
  open,
  onOpen,
  onTick,
  onEdit,
  onRemove,
  unit,
  pending,
  asking,
  onNumber,
}: {
  it: Item;
  open: boolean;
  onOpen: () => void;
  onTick: () => void;
  onEdit: (title: string, target: number | null) => void;
  onRemove: (always: boolean) => void;
  unit: string;
  pending: boolean;
  asking: boolean;
  onNumber: (n: number | null) => void;
}) {
  const [t, setT] = useState(it.title);
  const [num, setNum] = useState("");
  const passive = !it.own && !it.act; // follows its room; the box opens the room
  const [n, setN] = useState(it.target != null ? String(it.target) : "");
  const hue = ROOM_HUE[it.room];
  const frac = it.target ? Math.min(1, it.value / it.target) : 0;
  const over = it.limit && it.target != null && it.value > it.target;
  return (
    <li className={`td-row ${it.done ? "done" : ""}`} style={{ ["--hue" as string]: hue }}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label={passive ? `open ${it.room}` : it.done ? "mark not done" : "mark done"}
          aria-pressed={it.done}
          onClick={onTick}
          className={`td-check ${passive ? "passive" : ""}`}
          title={passive ? "fills itself from the room — tap to open it" : undefined}
        >
          <svg viewBox="0 0 16 16" aria-hidden>
            <path d="M3.5 8.5 6.6 11.4 12.5 4.8" />
          </svg>
        </button>
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className="flex items-baseline justify-between gap-3">
            <span className="td-title truncate">{it.title}</span>
            {it.target != null && (
              <span className={`shrink-0 font-mono text-[11px] tabular-nums ${over ? "text-[#ffb36b]" : "text-mute"}`}>
                {fmt(it.value)}/{fmt(it.target)}
                {it.unit ? ` ${it.unit}` : ""}
              </span>
            )}
          </span>
          {it.note && <span className="mt-0.5 block truncate font-mono text-[10.5px] text-mute">{it.note}</span>}
          {it.target != null && (
            <span className="td-mini mt-1.5 block">
              <span style={{ width: `${Math.max(it.value > 0 ? 3 : 0, frac * 100)}%`, background: over ? "#ffb36b" : hue }} />
            </span>
          )}
        </button>
      </div>
      {asking && it.act?.kind === "num" && (
        <form
          className="td-edit flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(num || (it.act?.kind === "num" ? it.act.suggest : 0));
            if (Number.isFinite(n) && n >= 0) onNumber(n);
          }}
        >
          <input
            autoFocus
            className="td-input w-28"
            inputMode="decimal"
            placeholder={String(it.act.suggest)}
            value={num}
            onChange={(e) => setNum(e.target.value.replace(/[^0-9.]/g, "").slice(0, 7))}
            aria-label={`${it.act.field} today`}
          />
          <span className="font-mono text-[11px] text-mute">{it.act.unit} today · saves to 42k</span>
          <button type="submit" disabled={pending} className="td-btn ml-auto">
            save
          </button>
        </form>
      )}
      {open && (
        <form
          className="td-edit"
          onSubmit={(e) => {
            e.preventDefault();
            onEdit(t.trim(), it.target != null && n ? Number(n) : null);
          }}
        >
          <div className="flex flex-wrap gap-2">
            <input className="td-input min-w-0 flex-1" value={t} onChange={(e) => setT(e.target.value)} placeholder="name" maxLength={120} aria-label="name" />
            {it.target != null && (
              <input className="td-input w-24" inputMode="decimal" value={n} onChange={(e) => setN(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="target" title={it.limit ? "limit" : "target"} />
            )}
            <button type="submit" disabled={pending} className="td-btn">
              save
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-mute">
            {!it.own && it.renamed && (
              <button type="button" className="hover:text-white" onClick={() => onEdit("", it.target)}>
                original name
              </button>
            )}
            {!it.once && (
              <button type="button" className="hover:text-white" onClick={() => onRemove(false)}>
                take off this {unit}
              </button>
            )}
            <button type="button" className="hover:text-white" onClick={() => onRemove(true)}>
              {it.own ? "delete" : "take off for good"}
            </button>
            {it.href && (
              <Link href={it.href} className="ml-auto hover:text-white">
                open {it.room === "mine" ? "" : it.room} →
              </Link>
            )}
          </div>
          {!it.own && <p className="mt-2 font-mono text-[10px] text-mute/70">name and target changes stay from now on · {it.target != null ? "ticks itself from the room" : "ticks itself when the room says so"}</p>}
        </form>
      )}
    </li>
  );
}

function AddRow({ unit, pending, onAdd }: { unit: string; pending: boolean; onAdd: (t: string, repeat: boolean) => void }) {
  const [t, setT] = useState("");
  const [repeat, setRepeat] = useState(false);
  return (
    <form
      className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!t.trim()) return;
        onAdd(t.trim(), repeat);
        setT("");
      }}
    >
      <input className="td-input min-w-0 flex-1" value={t} onChange={(e) => setT(e.target.value)} placeholder={`+ add to this ${unit}`} maxLength={120} aria-label={`add to this ${unit}`} />
      <button type="button" onClick={() => setRepeat(!repeat)} className={`td-chip ${repeat ? "on" : ""}`} aria-pressed={repeat}>
        {repeat ? `every ${unit}` : `just this ${unit}`}
      </button>
      <button type="submit" disabled={pending || !t.trim()} className="td-btn">
        add
      </button>
    </form>
  );
}
