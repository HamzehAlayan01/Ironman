"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { saveDay } from "@/app/actions";
import { CarbSheet } from "@/components/CarbSheet";
import { scoreColor, scoreLabel } from "@/lib/colors";
import { fmtDuration, parseDuration } from "@/lib/dates";
import { GREEN_SCORE, HABIT_COUNT, HABITS, habitStatus, runPoints, STEP_GOAL, SUPPLEMENTS } from "@/lib/game";
import type { DayPlan } from "@/lib/plan";
import type { DayLog, DayPatch } from "@/lib/types";

type NumKey = "weight" | "steps" | "protein" | "kcal" | "net_carbs" | "run_km";
type BoolKey = "acv" | "creatine" | "magnesium" | "omega3" | "zinc" | "window_kept" | "lift_done";

function buzz(p: number | number[]) {
  try {
    (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive && navigator.vibrate?.(p);
  } catch {}
}

const ENERGY = ["1", "2", "3", "4", "5"];

export function QuickLog({ initial, plan, readOnly, extra }: { initial: DayLog; plan: DayPlan; readOnly: boolean; extra?: ReactNode }) {
  const [log, setLog] = useState<DayLog>(initial);
  const [text, setText] = useState<Record<string, string>>(() => toText(initial));
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<DayPatch>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const [celebrate, setCelebrate] = useState(false);
  const wasPerfect = useRef(habitStatusScore(initial, plan) === HABIT_COUNT);
  const [chip, setChip] = useState<{ id: number; text: string } | null>(null);
  const prevScore = useRef(habitStatusScore(initial, plan));

  const pendingDate = useRef(initial.date);

  async function flush() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const patch = pending.current;
    const date = pendingDate.current;
    pending.current = {};
    if (!Object.keys(patch).length) return;
    const res = await saveDay(date, patch);
    if (!mounted.current) return;
    if (res.ok) {
      setStatus("saved");
      setError(null);
    } else {
      setStatus("error");
      setError(res.error);
    }
  }

  // new day selected → save anything pending for the old day, then reset
  useEffect(() => {
    if (pendingDate.current !== initial.date) {
      void flush();
      pendingDate.current = initial.date;
    }
    setLog(initial);
    setText(toText(initial));
    setStatus("idle");
  }, [initial.date]); // eslint-disable-line react-hooks/exhaustive-deps

  // leaving the page → don't lose the last edit
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void flush();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function queue(patch: DayPatch) {
    if (readOnly) return;
    pending.current = { ...pending.current, ...patch };
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }

  function setBool(k: BoolKey) {
    const v = !log[k];
    buzz(v ? 10 : 5);
    setLog((l) => ({ ...l, [k]: v }));
    queue({ [k]: v });
  }

  function setNum(k: NumKey, raw: string) {
    setText((t) => ({ ...t, [k]: raw }));
    const clean = raw.replace(",", ".").trim();
    const n = clean === "" ? null : Number(clean);
    if (n !== null && !Number.isFinite(n)) return;
    setLog((l) => ({ ...l, [k]: n }));
    queue({ [k]: n });
  }

  function setRunTime(raw: string) {
    setText((t) => ({ ...t, run_time: raw }));
    const s = parseDuration(raw);
    if (raw.trim() && s == null) return;
    setLog((l) => ({ ...l, run_seconds: s }));
    queue({ run_seconds: s });
  }

  const habits = habitStatus(log, plan);
  const score = HABITS.filter((h) => habits[h.key]).length;
  const green = score >= GREEN_SCORE && habits.diet;
  useEffect(() => {
    // +XP chip whenever a habit lands
    if (score > prevScore.current) {
      const gained = HABITS.filter((h) => habits[h.key]).reduce((a, h) => a + h.pts, 0);
      const before = prevScore.current;
      setChip({ id: Date.now(), text: score === HABIT_COUNT ? "all seven" : `+${score - before} habit${score - before > 1 ? "s" : ""} · ${gained} xp` });
    }
    prevScore.current = score;
    if (score === HABIT_COUNT && !wasPerfect.current) {
      wasPerfect.current = true;
      setCelebrate(true);
      buzz([30, 40, 30]);
      const t = setTimeout(() => setCelebrate(false), 1900);
      return () => clearTimeout(t);
    }
    if (score < HABIT_COUNT) wasPerfect.current = false;
  }, [score]); // eslint-disable-line react-hooks/exhaustive-deps
  const color = scoreColor(score, green);
  const toGreen = !habits.diet ? "diet decides the day" : green ? (score === HABIT_COUNT ? "all seven" : "green — streak safe") : `${GREEN_SCORE - score} more for green`;
  const pace = log.run_km && log.run_seconds ? fmtDuration(log.run_seconds / log.run_km) : null;
  const run = runPoints(plan, log.run_km);
  const fast = plan.ramadan ? "Fast kept" : "16:8 window";

  const liftLabel = plan.liftPlanned ? plan.lift.split(/ — | · | \(/)[0].toLowerCase() : !plan.km ? "walk + mobility" : "bonus lift";
  const carbCap = plan.keto ? (plan.carbCap ?? 30) : null;
  const showRun = !!plan.km || !!log.run_km || !!log.run_seconds;
  const kcalLeft = plan.macros.kcal - (log.kcal ?? 0);
  const protLeft = plan.macros.protein - (log.protein ?? 0);


  const tick = (on: boolean, auto?: boolean) => (
    <span className={`tk ${auto ? "auto" : ""} ${on ? "pop" : ""}`}>
      {on && (
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path className="tick-draw" d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      )}
    </span>
  );
  const num = (id: NumKey, unit: string, decimal = false) => (
    <span className="k-tnum">
      <input
        id={`k-in-${id}`}
        disabled={readOnly}
        value={text[id]}
        inputMode={decimal ? "decimal" : "numeric"}
        onChange={(e) => setNum(id, e.target.value)}
        onClick={(e) => e.stopPropagation()}
        placeholder="—"
        className="k-in tabular-nums"
        style={{ width: `${Math.max(1, text[id].length) * 0.6 + 0.15}em` }}
      />
      <small>{unit}</small>
    </span>
  );
  const bar = (f: number, c: string) => (
    <span className="k-rule mt-auto block">
      <i style={{ width: `${Math.min(1, Math.max(0, f)) * 100}%`, background: c, boxShadow: `0 0 10px ${c}` }} />
    </span>
  );
  // one tile per habit: the tick, the label, and — where the habit is a number — the input right there
  const tile = (key: (typeof HABITS)[number]["key"], c: string, lbl: string, body: ReactNode, opts: { tap?: () => void; auto?: boolean } = {}) => {
    const on = habits[key];
    const meta = HABITS.find((x) => x.key === key)!;
    return (
      <div
        key={key}
        role={opts.tap ? "button" : undefined}
        tabIndex={opts.tap && !readOnly ? 0 : undefined}
        onClick={opts.tap && !readOnly ? opts.tap : undefined}
        onKeyDown={opts.tap && !readOnly ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), opts.tap!()) : undefined}
        title={meta.label}
        className={`k-tile ${on ? "on" : ""} ${opts.tap ? "tap" : ""}`}
        style={{ ["--c" as string]: c }}
      >
        <span className="flex items-center justify-between">
          <span className="code">{meta.code}</span>
          {tick(on, opts.auto)}
        </span>
        <span className="lbl">{lbl}</span>
        {body}
      </div>
    );
  };

  return (
    <section className="k-sec k-log">
      {/* the whole day on one screen (2 Jan, his ask): habits with their numbers inside, then the rest in one row */}
      <div className="k-head !mb-4">
        <div>
          <p className="k-cap">
            {plan.dayType.toLowerCase()}
            <span className="hidden md:inline"> · green day = 5 of 7 with diet · dashed ticks itself</span>
          </p>
          <h2 className="k-h">
            habits<i>.</i>
          </h2>
        </div>
        <div className="relative text-right">
          {chip && (
            <span key={chip.id} className="xp-float pointer-events-none absolute -top-6 right-0 whitespace-nowrap font-mono text-[11px] text-xp">
              {chip.text}
            </span>
          )}
          <p className="text-[40px] font-black leading-[0.85] tracking-[-0.055em] tabular-nums md:text-[52px]" style={{ color }}>
            {score}
            <span className="text-[0.32em] tracking-[-0.02em] text-[#4b535c]">/{HABIT_COUNT}</span>
          </p>
          <p className="k-cap mt-1.5" style={{ color }}>
            {scoreLabel(score, green).toLowerCase()}
            {!readOnly && <span className="hidden text-mute md:inline"> · {toGreen}</span>}
          </p>
          <p className="k-note h-4">
            {status === "saving" && "saving…"}
            {status === "saved" && "saved"}
            {status === "error" && <span className="text-bad">{error}</span>}
            {readOnly && "a day ahead — plan only"}
          </p>
        </div>
      </div>

      <div className="k-tiles">
        {tile(
          "diet",
          "#3ddc84",
          plan.keto ? "kcal + net carbs" : "calories",
          <>
            {num("kcal", `/ ${plan.macros.kcal.toLocaleString()}`)}
            {carbCap != null && num("net_carbs", `g / ≤ ${carbCap}`, true)}
            {bar((log.kcal ?? 0) / plan.macros.kcal, log.kcal != null && log.kcal > plan.macros.kcal + 100 ? "#ef4565" : "#3ddc84")}
            <span className="sub">{log.kcal == null ? "nothing logged yet" : kcalLeft >= 0 ? `${kcalLeft.toLocaleString()} left` : `${(-kcalLeft).toLocaleString()} over`}</span>
          </>,
          { auto: true },
        )}
        {tile(
          "protein",
          "#2dd4bf",
          "protein",
          <>
            {num("protein", `/ ${plan.macros.protein} g`)}
            {bar((log.protein ?? 0) / plan.macros.protein, "#2dd4bf")}
            <span className="sub">{log.protein == null ? "—" : protLeft > 10 ? `${protLeft} g to go` : "there"}</span>
          </>,
          { auto: true },
        )}
        {tile(
          "training",
          "#ff8a4c",
          plan.liftPlanned && plan.km ? `${liftLabel} + run` : plan.liftPlanned ? liftLabel : plan.km ? `${plan.km} km run` : "walk + mobility",
          <>
            {!!plan.km && num("run_km", `/ ${plan.km} km`, true)}
            {(plan.liftPlanned || !plan.km) && (
              <button
                type="button"
                disabled={readOnly}
                onClick={(e) => {
                  e.stopPropagation();
                  setBool("lift_done");
                }}
                className={`k-chip ${log.lift_done ? "on" : ""}`}
              >
                {plan.liftPlanned ? "lift" : "walk"} {log.lift_done ? "✓" : "○"}
              </button>
            )}
            {!!plan.km && bar((log.run_km ?? 0) / plan.km, "#ff8a4c")}
          </>,
          { auto: !!plan.km && !plan.liftPlanned },
        )}
        {tile(
          "steps",
          "#8b9cff",
          "steps",
          <>
            {num("steps", `/ ${(STEP_GOAL / 1000).toFixed(1)}k`)}
            {bar((log.steps ?? 0) / STEP_GOAL, "#8b9cff")}
          </>,
          { auto: true },
        )}
        {tile("window", "#3ddc84", fast.toLowerCase(), <span className="sub">{plan.ramadan ? "suhoor → iftar" : "one eating window"}</span>, { tap: () => setBool("window_kept") })}
        {tile(
          "supplements",
          "#2dd4bf",
          "supplements",
          <span className="flex flex-wrap gap-1.5">
            {SUPPLEMENTS.map((sp) => (
              <button
                key={sp.key}
                type="button"
                disabled={readOnly}
                onClick={(e) => {
                  e.stopPropagation();
                  setBool(sp.key);
                }}
                className={`k-chip ${log[sp.key] ? "on" : ""}`}
              >
                {SUPP_SHORT[sp.key]}
              </button>
            ))}
          </span>,
          {
            tap: () => {
              const all = !habits.supplements;
              const patch: DayPatch = {};
              for (const sp of SUPPLEMENTS) patch[sp.key] = all;
              setLog((l) => ({ ...l, ...patch }));
              queue(patch);
              buzz(all ? [10, 30, 10] : 8);
            },
          },
        )}
        {tile("acv", "#f0a43a", "apple cider vinegar", <span className="sub">before the first meal</span>, { tap: () => setBool("acv") })}
      </div>

      <div className="k-row2">
        <label className="block cursor-text">
          <span className="k-cap">weight</span>
          <span className="k-mid mt-1.5 flex items-baseline">
            <input id="k-in-weight" disabled={readOnly} value={text.weight} inputMode="decimal" onChange={(e) => setNum("weight", e.target.value)} placeholder="—" className="k-in tabular-nums" style={{ width: `${Math.max(1, text.weight.length) * 0.6 + 0.12}em` }} />
            <small>kg</small>
          </span>
        </label>
        <div>
          <p className="k-cap">energy</p>
          <div className="mt-1.5 flex gap-2.5">
            {ENERGY.map((e, i) => {
              const on = log.energy === i + 1;
              return (
                <button
                  key={e}
                  type="button"
                  disabled={readOnly}
                  onClick={() => {
                    const v = on ? null : i + 1;
                    setLog((l) => ({ ...l, energy: v }));
                    queue({ energy: v });
                  }}
                  className={`text-[22px] font-extrabold transition ${on ? "text-white" : "text-[#3b424a] hover:text-fog"}`}
                >
                  {e}
                </button>
              );
            })}
          </div>
        </div>
        {showRun && (
          <div>
            <p className="k-cap">run · time{pace ? ` · ${pace}/km` : ""}{run.pts > 0 ? ` · +${run.pts} xp` : ""}</p>
            <input id="k-in-run_time" disabled={readOnly} value={text.run_time} onChange={(e) => setRunTime(e.target.value)} placeholder="h:mm:ss" className="k-in mt-1.5 w-full text-[22px] font-extrabold tracking-[-0.03em]" />
          </div>
        )}
        <label className={`block cursor-text ${showRun ? "" : "k-span2"}`}>
          <span className="k-cap">notes</span>
          <input
            disabled={readOnly}
            value={text.notes}
            onChange={(e) => {
              const v = e.target.value;
              setText((t) => ({ ...t, notes: v }));
              setLog((l) => ({ ...l, notes: v }));
              queue({ notes: v });
            }}
            placeholder="how the run felt, what you ate out…"
            className="mt-2 w-full bg-transparent py-1 font-mono text-[13px] text-white outline-none placeholder:text-mute/60"
          />
        </label>
      </div>
      <CarbSheet
        cap={plan.keto ? plan.carbCap : null}
        disabled={readOnly}
        onAdd={(g) => setNum("net_carbs", String(Math.round(((log.net_carbs ?? 0) + g) * 10) / 10))}
      />
      {extra}
      {score === HABIT_COUNT && !readOnly && celebrate && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
          <div className="perfect display text-7xl text-white md:text-9xl">perfect.</div>
        </div>
      )}
    </section>
  );
}

const SUPP_SHORT: Record<string, string> = { creatine: "creatine", magnesium: "mag", omega3: "omega-3", zinc: "zinc" };

function habitStatusScore(l: DayLog, p: DayPlan): number {
  const h = habitStatus(l, p);
  return HABITS.filter((x) => h[x.key]).length;
}

function toText(l: DayLog): Record<string, string> {
  const s = (v: number | null) => (v == null ? "" : String(v));
  return {
    weight: s(l.weight),
    steps: s(l.steps),
    protein: s(l.protein),
    kcal: s(l.kcal),
    net_carbs: s(l.net_carbs),
    run_km: s(l.run_km),
    run_time: l.run_seconds ? fmtDuration(l.run_seconds, l.run_seconds >= 3600) : "",
    notes: l.notes ?? "",
  };
}
