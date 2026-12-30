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

export function QuickLog({ initial, plan, readOnly }: { initial: DayLog; plan: DayPlan; readOnly: boolean }) {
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

  const focus = (id: string) => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const suppCount = SUPPLEMENTS.filter((sp) => log[sp.key]).length;
  const liftLabel = plan.liftPlanned ? plan.lift.split(/ — | · | \(/)[0].toLowerCase() : !plan.km ? "walk + mobility" : "bonus lift";
  const trainTap = () => (plan.liftPlanned || !plan.km ? setBool("lift_done") : focus("k-in-run_km"));
  const carbCap = plan.keto ? (plan.carbCap ?? 30) : null;
  const showRun = !!plan.km || !!log.run_km || !!log.run_seconds;
  const kcalLeft = plan.macros.kcal - (log.kcal ?? 0);
  const protLeft = plan.macros.protein - (log.protein ?? 0);

  const cols: { key: (typeof HABITS)[number]["key"]; c: string; lbl: string; sub: ReactNode; tap: () => void; auto?: boolean }[] = [
    {
      key: "diet",
      c: "#3ddc84",
      lbl: plan.keto ? "kcal + net carbs on target" : "calories on target",
      sub: log.kcal != null ? (<><b>{log.kcal.toLocaleString()}</b> / {plan.macros.kcal.toLocaleString()}{carbCap != null && log.net_carbs != null ? <> · <b>{log.net_carbs} g</b></> : null}</>) : "type it in fuel",
      tap: () => focus("k-in-kcal"),
      auto: true,
    },
    { key: "protein", c: "#2dd4bf", lbl: `${plan.macros.protein} g protein`, sub: log.protein != null ? (<><b>{log.protein}</b> / {plan.macros.protein} g</>) : "type it in fuel", tap: () => focus("k-in-protein"), auto: true },
    {
      key: "training",
      c: "#ff8a4c",
      lbl: plan.liftPlanned && plan.km ? `${liftLabel} + ${plan.km} km` : plan.liftPlanned ? `${liftLabel} as planned` : plan.km ? `${plan.km} km run` : "walk + mobility",
      sub: plan.km && !plan.liftPlanned ? (log.run_km ? <><b>{log.run_km}</b> / {plan.km} km</> : "log the run below") : log.lift_done ? <b>done</b> : "tap when done",
      tap: trainTap,
      auto: !!plan.km && !plan.liftPlanned,
    },
    { key: "steps", c: "#8b9cff", lbl: `${STEP_GOAL.toLocaleString()} steps`, sub: log.steps != null ? (<><b>{log.steps.toLocaleString()}</b> so far</>) : "type them in fuel", tap: () => focus("k-in-steps"), auto: true },
    { key: "window", c: "#3ddc84", lbl: fast.toLowerCase(), sub: plan.ramadan ? "suhoor → iftar" : "one eating window", tap: () => setBool("window_kept") },
    { key: "supplements", c: "#2dd4bf", lbl: "creatine · magnesium · omega-3 · zinc", sub: <><b>{suppCount}</b> of 4 taken</>, tap: () => {
        const all = !habits.supplements;
        const patch: DayPatch = {};
        for (const sp of SUPPLEMENTS) patch[sp.key] = all;
        setLog((l) => ({ ...l, ...patch }));
        queue(patch);
        buzz(all ? [10, 30, 10] : 8);
      } },
    { key: "acv", c: "#f0a43a", lbl: "apple cider vinegar", sub: "before the first meal", tap: () => setBool("acv") },
  ];

  return (
    <>
      {/* habits */}
      <section className="k-sec">
        <div className="k-head">
          <div>
            <p className="k-cap">habits · green day = 5 of 7 with diet</p>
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
            <p className="text-[48px] font-black leading-[0.85] tracking-[-0.055em] tabular-nums md:text-[68px]" style={{ color }}>
              {score}
              <span className="text-[0.32em] tracking-[-0.02em] text-[#4b535c]">/{HABIT_COUNT}</span>
            </p>
            <p className="k-cap mt-2" style={{ color }}>
              {scoreLabel(score, green).toLowerCase()}
              {!readOnly && <span className="text-mute"> · {toGreen}</span>}
            </p>
            <p className="k-note mt-1 h-4">
              {status === "saving" && "saving…"}
              {status === "saved" && "saved"}
              {status === "error" && <span className="text-bad">{error}</span>}
              {readOnly && "a day ahead — plan only"}
            </p>
          </div>
        </div>
        <div className="k-habits">
          {cols.map((h) => {
            const on = habits[h.key];
            const meta = HABITS.find((x) => x.key === h.key)!;
            return (
              <button key={h.key} type="button" disabled={readOnly} onClick={h.tap} title={meta.label} className={`k-hb ${on ? "on" : ""}`} style={{ ["--c" as string]: h.c }}>
                <span className="code">{meta.code}</span>
                <span className="lbl">{h.lbl}</span>
                <span className="sub">{h.sub}</span>
                <span className={`tk ${h.auto ? "auto" : ""} ${on ? "pop" : ""}`}>
                  {on && (
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path className="tick-draw" d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <div className="k-supps">
          {SUPPLEMENTS.map((sp) => (
            <button key={sp.key} type="button" disabled={readOnly} onClick={() => setBool(sp.key)} className={log[sp.key] ? "on" : ""}>
              {sp.label.toLowerCase()} {log[sp.key] ? "✓" : "○"}
            </button>
          ))}
          <span className="k-note ml-auto hidden md:inline">dashed = ticks itself from the numbers</span>
        </div>
        {score === HABIT_COUNT && !readOnly && celebrate && (
          <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
            <div className="perfect display text-7xl text-white md:text-9xl">perfect.</div>
          </div>
        )}
      </section>

      {/* fuel */}
      <section className="k-sec">
        <div className="k-head">
          <div>
            <p className="k-cap">{plan.dayType.toLowerCase()} · tap a number to log it</p>
            <h2 className="k-h">
              fuel<i>.</i>
            </h2>
          </div>
        </div>
        <div className="k-grid grid-cols-2 md:grid-cols-3">
          <Big
            id="kcal"
            className="k-r0 col-span-2 border-b border-[#16191d] !pl-0 md:col-span-1 md:border-b-0"
            label="calories"
            value={text.kcal}
            onChange={(v) => setNum("kcal", v)}
            unit={`/ ${plan.macros.kcal.toLocaleString()}`}
            fill={(log.kcal ?? 0) / plan.macros.kcal}
            color={log.kcal != null && log.kcal > plan.macros.kcal + 100 ? "#ef4565" : "#3ddc84"}
            note={log.kcal == null ? "nothing logged yet" : kcalLeft >= 0 ? `${kcalLeft.toLocaleString()} left` : `${(-kcalLeft).toLocaleString()} over`}
            disabled={readOnly}
          />
          <Big
            id="protein"
            className="k-l0 md:!pl-5"
            label="protein"
            value={text.protein}
            onChange={(v) => setNum("protein", v)}
            unit={`/ ${plan.macros.protein} g`}
            fill={(log.protein ?? 0) / plan.macros.protein}
            color="#2dd4bf"
            note={log.protein == null ? "—" : protLeft > 10 ? `${protLeft} g to go` : "there"}
            disabled={readOnly}
          />
          <Big
            id="net_carbs"
            label="net carbs"
            value={text.net_carbs}
            onChange={(v) => setNum("net_carbs", v)}
            unit={carbCap != null ? `/ ≤ ${carbCap} g` : `/ ~${plan.macros.carbs} g`}
            fill={(log.net_carbs ?? 0) / (carbCap ?? plan.macros.carbs ?? 1)}
            color={carbCap != null && (log.net_carbs ?? 0) > carbCap ? "#ef4565" : "#f0a43a"}
            note={carbCap == null ? "carbs are back" : log.net_carbs == null ? "—" : log.net_carbs <= carbCap ? `${Math.round((carbCap - log.net_carbs) * 10) / 10} g of room` : "over the cap"}
            disabled={readOnly}
          />
        </div>
        <div className="k-grid grid-cols-2 md:grid-cols-3">
          <Mid id="weight" label="weight" unit="kg" value={text.weight} onChange={(v) => setNum("weight", v)} disabled={readOnly} decimal />
          <Mid className="k-r0" id="steps" label="steps" unit={`/ ${STEP_GOAL.toLocaleString()}`} value={text.steps} onChange={(v) => setNum("steps", v)} disabled={readOnly} />
          <div className="col-span-2 border-t border-[#16191d] !pl-0 md:col-span-1 md:border-t-0 md:!pl-5">
            <p className="k-cap">energy · 1 empty · 5 strong</p>
            <div className="mt-2 flex gap-3">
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
                    className={`k-mid transition ${on ? "text-white" : "text-[#3b424a] hover:text-fog"}`}
                  >
                    {e}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <CarbSheet
          cap={plan.keto ? plan.carbCap : null}
          disabled={readOnly}
          onAdd={(g) => setNum("net_carbs", String(Math.round(((log.net_carbs ?? 0) + g) * 10) / 10))}
        />
        <textarea
          disabled={readOnly}
          value={text.notes}
          onChange={(e) => {
            const v = e.target.value;
            setText((t) => ({ ...t, notes: v }));
            setLog((l) => ({ ...l, notes: v }));
            queue({ notes: v });
          }}
          placeholder="notes — how the run felt, what you ate out, anything"
          rows={2}
          className="mt-0 w-full resize-none border-b border-[#22272d] bg-transparent py-4 font-mono text-sm outline-none placeholder:text-mute/60 focus:border-gem"
        />
      </section>

      {/* run */}
      {showRun && (
        <section className="k-sec">
          <div className="k-head">
            <div>
              <p className="k-cap">{plan.km ? `${plan.run.toLowerCase()} · plan ${plan.km} km` : "a run off the plan"}</p>
              <h2 className="k-h">
                run<i>.</i>
              </h2>
            </div>
            {run.pts > 0 && <span className="font-mono text-lg font-bold text-gem">+{run.pts} xp</span>}
          </div>
          <div className="k-grid grid-cols-3">
            <Big id="run_km" label="km" value={text.run_km} onChange={(v) => setNum("run_km", v)} unit={plan.km ? `/ ${plan.km}` : ""} fill={plan.km ? (log.run_km ?? 0) / plan.km : 0} color="#ff8a4c" decimal disabled={readOnly} />
            <div>
              <p className="k-cap">time · h:mm:ss</p>
              <input
                id="k-in-run_time"
                disabled={readOnly}
                value={text.run_time}
                onChange={(e) => setRunTime(e.target.value)}
                placeholder="—"
                className="k-in k-mid mt-3 w-full"
              />
            </div>
            <div>
              <p className="k-cap">pace</p>
              <p className="k-mid mt-3">{pace ?? <span className="text-[#3b424a]">—</span>}<small>/km</small></p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** A huge number you type into: label, the number (the input itself), its unit, a thin bar, one line under it. */
function Big({
  id,
  label,
  value,
  onChange,
  unit,
  fill,
  color,
  note,
  disabled,
  decimal,
  className = "",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  fill: number;
  color: string;
  note?: string;
  disabled?: boolean;
  decimal?: boolean;
  className?: string;
}) {
  return (
    <label className={`block cursor-text ${className}`}>
      <span className="k-cap">{label}</span>
      <span className="k-big mt-3 flex items-baseline">
        <input
          id={`k-in-${id}`}
          disabled={disabled}
          value={value}
          inputMode={decimal ? "decimal" : "numeric"}
          onChange={(e) => onChange(e.target.value)}
          placeholder="—"
          className="k-in tabular-nums"
          style={{ width: `${Math.max(1, value.length) * 0.6 + 0.12}em` }}
        />
        {unit && <small>{unit}</small>}
      </span>
      <span className="k-rule mt-5 block">
        <i style={{ width: `${Math.min(1, Math.max(0, fill)) * 100}%`, background: color, boxShadow: `0 0 12px ${color}` }} />
      </span>
      {note && <span className="k-note mt-2.5 block">{note}</span>}
    </label>
  );
}

function Mid({
  className = "",
  id,
  label,
  unit,
  value,
  onChange,
  disabled,
  decimal,
}: {
  id: string;
  label: string;
  unit?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  decimal?: boolean;
  className?: string;
}) {
  return (
    <label className={`block cursor-text ${className}`}>
      <span className="k-cap">{label}</span>
      <span className="k-mid mt-2 flex items-baseline">
        <input
          id={`k-in-${id}`}
          disabled={disabled}
          value={value}
          inputMode={decimal ? "decimal" : "numeric"}
          onChange={(e) => onChange(e.target.value)}
          placeholder="—"
          className="k-in tabular-nums"
          style={{ width: `${Math.max(1, value.length) * 0.6 + 0.12}em` }}
        />
        {unit && <small>{unit}</small>}
      </span>
    </label>
  );
}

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
