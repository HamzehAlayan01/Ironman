"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { reorderPlan } from "@/app/read/actions";
import { MONTHS, type ItemState } from "@/lib/readPlan";
import { PlanItemActions } from "./PlanForms";

export type BoardItem = { id: string; title: string; author: string | null; state: ItemState; pct: number };
type Lists = { long: BoardItem[]; short: BoardItem[] };
type Key = keyof Lists;

const slotLabel = (list: Key, i: number) =>
  list === "long" ? MONTHS[Math.min(11, i)] : `${MONTHS[Math.min(11, Math.floor(i / 2))].slice(0, 3)} · ${i % 2 ? "16–end" : "1–15"}`;
const monthOf = (list: Key, i: number) => (list === "long" ? Math.min(12, i + 1) : Math.min(12, Math.floor(i / 2) + 1));

function Row({ item, list, index, now }: { item: BoardItem; list: Key; index: number; now: number }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [open, setOpen] = useState(false);
  const isNow = monthOf(list, index) === now;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-xl border px-2.5 py-2 ${isDragging ? "opacity-30" : ""} ${isNow ? "border-lamp/30 bg-lamp/[0.05]" : "border-lilac/10 bg-black/[0.045]"}`}
    >
      <div className="flex items-center gap-2.5">
        <button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`drag ${item.title}`}
          className="flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-snow/35 hover:bg-snow/5 hover:text-snow/70 active:cursor-grabbing"
        >
          <svg viewBox="0 0 10 16" className="h-4 w-2.5" fill="currentColor" aria-hidden>
            {[2, 8, 14].map((y) => (
              <g key={y}>
                <circle cx="2.5" cy={y} r="1.3" />
                <circle cx="7.5" cy={y} r="1.3" />
              </g>
            ))}
          </svg>
        </button>
        <span className={`w-[4.6rem] shrink-0 font-mono text-[10px] ${isNow ? "font-bold text-lamp" : "text-snow/45"}`}>{slotLabel(list, index)}</span>
        <button type="button" onClick={() => setOpen(!open)} className="min-w-0 flex-1 text-left">
          <span className={`block truncate font-serif text-[15px] ${item.state === "done" ? "text-gild" : "text-snow/90"}`}>{item.title}</span>
          {item.author && <span className="block truncate font-mono text-[10px] text-snow/40">{item.author}</span>}
        </button>
        {item.state === "reading" ? (
          <span className="shrink-0 font-mono text-[10px] tabular-nums text-lilac">{Math.round(item.pct * 100)}%</span>
        ) : (
          <span className={`r-lamp shrink-0 ${item.state === "done" ? "on" : ""}`} />
        )}
      </div>
      {open && !isDragging && (
        <div className="mt-2 space-y-2 pl-8">
          <Link href={`/read/book/${item.id}`} className="inline-block font-mono text-[11px] text-lamp underline-offset-2 hover:underline">
            open its page — notes, quotes, takeaways →
          </Link>
          <PlanItemActions id={item.id} state={item.state} month={monthOf(list, index)} slot={list} />
        </div>
      )}
    </li>
  );
}

function Column({ list, items, now, title, hint }: { list: Key; items: BoardItem[]; now: number; title: string; hint: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${list}` });
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <div className="r-label">{title}</div>
        <div className="font-mono text-[10px] text-snow/40">{hint}</div>
      </div>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className={`mt-3 min-h-16 space-y-1.5 rounded-xl transition ${isOver ? "bg-lilac/[0.04]" : ""}`}>
          {items.map((it, i) => (
            <Row key={it.id} item={it} list={list} index={i} now={now} />
          ))}
          {items.length === 0 && <li className="rounded-xl border border-dashed border-lilac/15 p-4 text-center font-mono text-[11px] text-snow/40">drop a book here</li>}
        </ul>
      </SortableContext>
    </div>
  );
}

/**
 * The reading order, drag and drop: long books take January → December in order, short books two a month. Drag between
 * the lists to make a book long or short. Saves on drop; the page catches up after.
 */
export function PlanBoard({ long, short, now }: { long: BoardItem[]; short: BoardItem[]; now: number }) {
  const [lists, setLists] = useState<Lists>({ long, short });
  const [active, setActive] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // the server's order wins after each save (or when something else on the page changed it)
  const key = [...long, ...short].map((i) => `${i.id}:${i.state}`).join(",");
  useEffect(() => setLists({ long, short }), [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const where = (id: string): Key | null => {
    if (id === "col-long") return "long";
    if (id === "col-short") return "short";
    if (lists.long.some((i) => i.id === id)) return "long";
    if (lists.short.some((i) => i.id === id)) return "short";
    return null;
  };
  const item = active ? [...lists.long, ...lists.short].find((i) => i.id === active) : null;

  const onStart = (e: DragStartEvent) => {
    setActive(String(e.active.id));
    setMsg(null);
    try {
      navigator.vibrate?.(8);
    } catch {}
  };
  // moving across the two lists happens while dragging, so the gap opens where it will land
  const onOver = (e: DragOverEvent) => {
    const from = where(String(e.active.id));
    const to = e.over ? where(String(e.over.id)) : null;
    if (!from || !to || from === to) return;
    setLists((l) => {
      const moving = l[from].find((i) => i.id === e.active.id);
      if (!moving) return l;
      const overIndex = l[to].findIndex((i) => i.id === e.over!.id);
      const at = overIndex < 0 ? l[to].length : overIndex;
      return { ...l, [from]: l[from].filter((i) => i.id !== moving.id), [to]: [...l[to].slice(0, at), moving, ...l[to].slice(at)] } as Lists;
    });
  };
  const onEnd = (e: DragEndEvent) => {
    setActive(null);
    const list = where(String(e.active.id));
    if (!list || !e.over) return;
    let next = lists;
    const a = lists[list].findIndex((i) => i.id === e.active.id);
    const b = lists[list].findIndex((i) => i.id === e.over!.id);
    if (b >= 0 && a !== b) next = { ...lists, [list]: arrayMove(lists[list], a, b) };
    setLists(next);
    const ids = (l: BoardItem[]) => l.map((i) => i.id);
    if (ids(next.long).join() === ids(long).join() && ids(next.short).join() === ids(short).join()) return;
    start(async () => {
      const r = await reorderPlan(ids(next.long), ids(next.short));
      setMsg(r.ok ? { ok: true, text: "Order saved" } : { ok: false, text: r.error });
      if (!r.ok) setLists({ long, short });
    });
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onStart} onDragOver={onOver} onDragEnd={onEnd} onDragCancel={() => setLists({ long, short })}>
      <div className="grid gap-6 md:grid-cols-2">
        <Column list="long" items={lists.long} now={now} title="long books · one a month" hint="drag to reorder" />
        <Column list="short" items={lists.short} now={now} title="short books · two a month" hint="drag across to swap" />
      </div>
      <DragOverlay>
        {item ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-lamp/60 bg-canal px-2.5 py-2 shadow-2xl">
            <span className="w-6 text-center text-snow/50">⋮⋮</span>
            <span className="truncate font-serif text-[15px] text-snow">{item.title}</span>
          </div>
        ) : null}
      </DragOverlay>
      <p className="mt-3 h-4 font-mono text-[11px]">
        {saving ? <span className="text-snow/50">saving…</span> : msg ? <span className={msg.ok ? "text-gild" : "text-lilac"}>{msg.text}</span> : <span className="text-snow/35">tap a title for start · finished · move</span>}
      </p>
    </DndContext>
  );
}
