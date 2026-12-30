"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  addBonus,
  addTakeaway,
  bookToBonus,
  deleteTakeaway,
  openPlanned,
  reviewTakeawayAction,
  saveNotebook,
  startPlanned,
  updateTakeaway,
} from "@/app/read/actions";
import {
  askOf,
  BOOK_FIELDS,
  filled,
  MODES,
  sectionsFor,
  TAKEAWAY_WORD,
  type NbMode,
  type NbPhase,
  type Takeaway,
  type TakeawayStatus,
} from "@/lib/notebook";
import { chip, ghost, rBtn, rInput } from "./ReadForms";
import { useAutosave, type SaveState } from "./useAutosave";

type R = { ok: true } | { ok: false; error: string };
function useRun() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<R>, okText = "Saved", after?: () => void) =>
    start(async () => {
      const r = await fn();
      setMsg(
        r.ok
          ? okText
            ? { ok: true, text: okText }
            : null
          : { ok: false, text: r.error },
      );
      if (r.ok) after?.();
    });
  const note = msg && (
    <span
      className={`font-mono text-[11px] ${msg.ok ? "text-gild" : "text-lilac"}`}
    >
      {msg.text}
    </span>
  );
  return { pending, run, note };
}

function Saved({ s, demo }: { s: SaveState; demo: boolean }) {
  if (demo)
    return (
      <span className="font-mono text-[10px] text-snow/40">
        demo · not saved
      </span>
    );
  const t =
    s.s === "saving"
      ? "saving…"
      : s.s === "dirty"
        ? "writing…"
        : s.s === "saved"
          ? "saved"
          : s.s === "error"
            ? `not saved — ${s.error}`
            : "autosaves";
  return (
    <span
      className={`font-mono text-[10px] ${s.s === "error" ? "text-blush" : "text-snow/40"}`}
    >
      {t}
    </span>
  );
}

const PHASES: { id: NbPhase; label: string; line: string }[] = [
  { id: "before", label: "before", line: "a minute before you start" },
  { id: "while", label: "while reading", line: "fill these as you go" },
  { id: "after", label: "after", line: "when you close the last page" },
];

// ---------------------------------------------------------------- the notebook

export function Notebook({
  bookId,
  mode: savedMode,
  guess,
  fields: savedFields,
  rating: savedRating,
  takeaway,
  change,
  phase: startPhase,
  demo,
  missing,
}: {
  bookId: string;
  mode: NbMode | null;
  guess: NbMode;
  fields: Record<string, string>;
  rating: number | null;
  takeaway: string | null;
  change: string | null;
  phase: NbPhase;
  demo: boolean;
  missing: boolean;
}) {
  const [mode, setMode] = useState<NbMode>(savedMode ?? guess);
  const [picked, setPicked] = useState(!!savedMode);
  const [phase, setPhase] = useState<NbPhase>(startPhase);
  const [fields, setFields] = useState(savedFields);
  const [book, setBook] = useState({
    takeaway: takeaway ?? "",
    change: change ?? "",
  });
  const [rating, setRating] = useState<number | null>(savedRating);
  const { state, queue, flush } = useAutosave<{
    mode?: string;
    fields?: Record<string, string>;
    rating?: number | null;
    takeaway?: string;
    change?: string;
  }>((p) => saveNotebook(bookId, p));
  const save = demo || missing ? () => {} : queue;
  const f = filled(mode, fields, {
    takeaway: book.takeaway,
    change: book.change,
  });

  if (missing)
    return (
      <div className="r-card p-5 font-serif text-snow/85">
        The notebook needs its tables — run the &ldquo;notebook per book&rdquo;
        block at the end of{" "}
        <code className="font-mono text-xs">supabase/schema.sql</code>, then
        reload.
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="r-card space-y-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="r-label">what kind of book is it?</span>
          <Saved s={state} demo={demo} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              className={chip(mode === m.id)}
              onClick={() => {
                setMode(m.id);
                setPicked(true);
                save({ mode: m.id });
              }}
              title={m.line}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="font-mono text-[11px] text-snow/50">
          {MODES.find((m) => m.id === mode)!.line}
          {!picked && " · my guess — tap to change"} · {f.done} of {f.total}{" "}
          written
        </p>
        <div className="flex gap-1 border-t border-lilac/10 pt-3">
          {PHASES.map((p) => (
            <button
              key={p.id}
              onClick={() => (void flush(), setPhase(p.id))}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs transition ${phase === p.id ? "bg-snow text-night" : "text-snow/60 hover:text-snow"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="font-serif text-sm italic text-snow/55">
          {PHASES.find((p) => p.id === phase)!.line}
        </p>
      </div>

      {sectionsFor(mode, phase).map((s) => (
        <label key={s.id} className="r-card block space-y-2 p-5">
          <span className="block font-serif text-xl text-snow">{s.title}</span>
          <span className="block font-serif text-sm italic text-snow/60">
            {askOf(s, mode)}
          </span>
          <textarea
            value={fields[s.id] ?? ""}
            onChange={(e) => {
              const next = { ...fields, [s.id]: e.target.value };
              setFields(next);
              // the first words also keep the (guessed) kind of book
              save(picked ? { fields: next } : { fields: next, mode });
              if (!picked) setPicked(true);
            }}
            rows={s.rows}
            placeholder={s.hint ?? "…"}
            className={`${rInput} !font-serif !text-[16px] !font-normal leading-relaxed [field-sizing:content]`}
            style={{ minHeight: `${s.rows * 1.65 + 1.4}em` }}
          />
        </label>
      ))}

      {phase === "after" && (
        <div className="r-card space-y-4 p-5">
          {BOOK_FIELDS.map((b) => (
            <label key={b.id} className="block space-y-1.5">
              <span className="block font-serif text-xl text-snow">
                {b.title}
              </span>
              <span className="block font-serif text-sm italic text-snow/60">
                {b.ask}
              </span>
              <input
                value={book[b.id]}
                maxLength={280}
                onChange={(e) => {
                  setBook({ ...book, [b.id]: e.target.value });
                  save({ [b.id]: e.target.value });
                }}
                className={`${rInput} !font-serif !font-normal`}
              />
            </label>
          ))}
          <div>
            <span className="r-label">my rating</span>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-label={`${n} of 5`}
                  onClick={() => {
                    const v = rating === n ? null : n;
                    setRating(v);
                    save(picked ? { rating: v } : { rating: v, mode });
                  }}
                  className={`text-2xl transition ${rating != null && n <= rating ? "text-gild" : "text-snow/20 hover:text-snow/50"}`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- takeaways

const SUGGEST = ["Tal3at", "my product", "teaching", "42k", "me"];

export function Takeaways({
  bookId,
  items,
  labels,
  mode,
  demo,
}: {
  bookId: string;
  items: Takeaway[];
  labels: string[];
  mode: NbMode;
  demo: boolean;
}) {
  const { pending, run, note } = useRun();
  const [txt, setTxt] = useState("");
  const [useFor, setUseFor] = useState("");
  const chips = [...new Set([...labels, ...SUGGEST])].slice(0, 8);
  const title =
    mode === "ideas" ? "Actionable takeaways" : "What I take from it";
  const ask =
    mode === "ideas"
      ? "Lessons you'll actually use — written as something to do. Tag what it's for, and it comes back to you until it's yours."
      : "A story can change how you act too. What will you carry from it?";
  return (
    <div className="space-y-4">
      <div className="r-card space-y-3 p-5">
        <div>
          <h3 className="font-serif text-xl text-snow">{title}</h3>
          <p className="font-serif text-sm italic text-snow/60">{ask}</p>
        </div>
        <textarea
          value={txt}
          onChange={(e) => setTxt(e.target.value)}
          rows={2}
          placeholder={
            mode === "ideas"
              ? "e.g. Make the first ad a free value post, then ask."
              : "e.g. Patience is a plan, not waiting."
          }
          className={`${rInput} !font-serif !font-normal`}
        />
        <div className="space-y-1.5">
          <span className="r-label">for</span>
          <div className="flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                className={chip(useFor.toLowerCase() === c.toLowerCase())}
                onClick={() =>
                  setUseFor(useFor.toLowerCase() === c.toLowerCase() ? "" : c)
                }
              >
                {c}
              </button>
            ))}
            <input
              value={useFor}
              onChange={(e) => setUseFor(e.target.value)}
              placeholder="or type…"
              className="w-28 rounded-full border border-lilac/15 bg-transparent px-3 py-1.5 font-mono text-xs text-snow outline-none"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            className={rBtn}
            disabled={pending || demo || !txt.trim()}
            onClick={() =>
              run(
                () => addTakeaway(bookId, txt, useFor || null),
                "Kept",
                () => setTxt(""),
              )
            }
          >
            keep it
          </button>
          {note}
          {demo && (
            <span className="font-mono text-[11px] text-snow/40">
              demo · not saved
            </span>
          )}
        </div>
      </div>

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((t) => (
            <TakeawayRow key={t.id} t={t} demo={demo} />
          ))}
        </ul>
      ) : (
        <p className="font-serif italic text-snow/50">
          Nothing kept yet. One real lesson beats ten highlights.
        </p>
      )}
    </div>
  );
}

function TakeawayRow({ t, demo }: { t: Takeaway; demo: boolean }) {
  const { pending, run, note } = useRun();
  const [sure, setSure] = useState(false);
  const STATUSES: TakeawayStatus[] = ["idea", "trying", "habit", "dropped"];
  return (
    <li className={`r-card p-4 ${t.status === "dropped" ? "opacity-50" : ""}`}>
      <p className="font-serif text-[17px] leading-snug text-snow">{t.text}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {t.use_for && (
          <span className="rounded-full bg-lamp/15 px-2.5 py-1 font-mono text-[11px] text-lamp">
            for {t.use_for}
          </span>
        )}
        {STATUSES.map((s) => (
          <button
            key={s}
            disabled={pending || demo}
            className={chip(t.status === s)}
            onClick={() => run(() => updateTakeaway(t.id, { status: s }), "")}
          >
            {TAKEAWAY_WORD[s]}
          </button>
        ))}
        <button
          disabled={pending || demo}
          className="ml-auto font-mono text-[11px] text-snow/40 hover:text-snow"
          onClick={() =>
            sure ? run(() => deleteTakeaway(t.id), "") : setSure(true)
          }
        >
          {sure ? "delete?" : "✕"}
        </button>
        {note}
      </div>
    </li>
  );
}

/** On the reading room's Today: one or two lessons back for a check — did you use it? */
export function LessonReview({
  t,
  book,
}: {
  t: Pick<Takeaway, "id" | "text" | "use_for">;
  book: string | null;
}) {
  const { pending, run, note } = useRun();
  const [done, setDone] = useState<string | null>(null);
  return (
    <li className="space-y-2 rounded-xl bg-black/[0.045] px-4 py-3">
      <p className="font-serif text-[17px] leading-snug text-snow">{t.text}</p>
      <p className="font-mono text-[11px] text-snow/45">
        {book}
        {t.use_for ? ` · for ${t.use_for}` : ""}
      </p>
      {done ? (
        <p className="font-mono text-[11px] text-gild">{done}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            className={ghost}
            disabled={pending}
            onClick={() =>
              run(
                () => reviewTakeawayAction(t.id, "used"),
                "",
                () => setDone("nice — it'll come back later"),
              )
            }
          >
            I used it
          </button>
          <button
            className={ghost}
            disabled={pending}
            onClick={() =>
              run(
                () => reviewTakeawayAction(t.id, "notyet"),
                "",
                () => setDone("back in 3 days"),
              )
            }
          >
            not yet
          </button>
          <button
            className={ghost}
            disabled={pending}
            onClick={() =>
              run(
                () => reviewTakeawayAction(t.id, "habit"),
                "",
                () => setDone("it's yours now"),
              )
            }
          >
            it&apos;s mine now
          </button>
          {note}
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------- bonus books + list books not on the shelf yet

export function BonusForm() {
  const { pending, run, note } = useRun();
  const [audio, setAudio] = useState(false);
  const [k, setK] = useState(0);
  return (
    <form
      key={k}
      action={(fd) =>
        run(
          () => addBonus(fd),
          "On the bonus shelf",
          () => setK(k + 1),
        )
      }
      className="grid grid-cols-6 gap-2"
    >
      <input
        name="title"
        required
        placeholder="title"
        className={`${rInput} col-span-6 sm:col-span-3`}
      />
      <input
        name="author"
        placeholder="author"
        className={`${rInput} col-span-6 sm:col-span-3`}
      />
      <div className="col-span-6 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className={chip(!audio)}
          onClick={() => setAudio(false)}
        >
          book
        </button>
        <button
          type="button"
          className={chip(audio)}
          onClick={() => setAudio(true)}
        >
          audiobook
        </button>
        <input type="hidden" name="kind" value={audio ? "audio" : "book"} />
        <input
          name="amount"
          inputMode="decimal"
          placeholder={audio ? "hours (e.g. 6.5)" : "pages"}
          className={`${rInput} !w-36`}
        />
        <label className="flex items-center gap-2 font-mono text-xs text-snow/70">
          <input
            type="checkbox"
            name="start"
            className="size-4 accent-[#ffb43d]"
          />{" "}
          I&apos;m reading it now
        </label>
      </div>
      <div className="col-span-6 flex items-center gap-3">
        <button className={rBtn} disabled={pending}>
          add a bonus book
        </button>
        {note}
      </div>
      <p className="col-span-6 font-mono text-[10px] text-snow/40">
        If it's already on your shelf (e.g. an audiobook from Spotify), it's
        linked, not copied.
      </p>
    </form>
  );
}

/** A list book with no shelf row yet: start it, or open its notebook (makes a queued shelf book). */
export function PlanOpen({
  planId,
  demo,
  startOnly = false,
}: {
  planId: string;
  demo: boolean;
  startOnly?: boolean;
}) {
  const router = useRouter();
  const { pending, run, note } = useRun();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        className={rBtn}
        disabled={pending || demo}
        onClick={() =>
          run(
            () => startPlanned(planId),
            "Started",
            () => router.refresh(),
          )
        }
      >
        start reading it
      </button>
      {!startOnly && (
        <button
          className={ghost}
          disabled={pending || demo}
          onClick={() =>
            run(
              async () => {
                const r = await openPlanned(planId);
                return r.ok ? { ok: true } : r;
              },
              "",
              () => router.refresh(),
            )
          }
        >
          open its notebook (before I start)
        </button>
      )}
      {note}
    </div>
  );
}

export function ToBonus({ bookId, demo }: { bookId: string; demo: boolean }) {
  const { pending, run, note } = useRun();
  return (
    <span className="inline-flex items-center gap-2">
      <button
        className={ghost}
        disabled={pending || demo}
        onClick={() => run(() => bookToBonus(bookId), "On the bonus shelf")}
      >
        put it on the 2027 bonus shelf
      </button>
      {note}
    </span>
  );
}
