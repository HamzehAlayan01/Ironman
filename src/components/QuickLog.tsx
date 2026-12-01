"use client";

import { useEffect, useRef, useState } from "react";
import { saveDay } from "@/app/actions";
import { scoreColor, scoreLabel } from "@/lib/colors";
import { fmtDuration, parseDuration } from "@/lib/dates";
import { HABITS, habitStatus, runPoints, STEP_GOAL } from "@/lib/game";
import type { DayPlan } from "@/lib/plan";
import type { DayLog, DayPatch } from "@/lib/types";

type NumKey = "weight" | "steps" | "protein" | "kcal" | "net_carbs" | "sleep_h" | "run_km";
type BoolKey = "acv" | "creatine" | "magnesium" | "electrolytes" | "window_kept" | "lift_done" | "meal_prep";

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
  const wasPerfect = useRef(habitStatusScore(initial, plan) === 9);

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
  useEffect(() => {
    if (score === 9 && !wasPerfect.current) {
      wasPerfect.current = true;
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 1900);
      return () => clearTimeout(t);
    }
    if (score < 9) wasPerfect.current = false;
  }, [score]);
  const color = scoreColor(score);
  const pace = log.run_km && log.run_seconds ? fmtDuration(log.run_seconds / log.run_km) : null;
  const run = runPoints(plan, log.run_km);
  const fast = plan.ramadan ? "Fast kept" : "16:8 window";

  return (
    <div className="space-y-4">
      {/* score */}
      <div className="rounded-2xl border border-white/[0.06] bg-panel/80 p-4 md:p-5">
        <div className="flex items-end justify-between">
          <div>
            <div className="label">habits</div>
            <div className="text-5xl font-black tabular-nums tracking-tighter" style={{ color }}>
              {score}
              <span className="text-xl text-mute">/9</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-bold" style={{ color }}>
              {scoreLabel(score)}
            </div>
            <div className="text-xs text-mute">
              {status === "saving" && "Saving…"}
              {status === "saved" && "Saved"}
              {status === "error" && <span className="text-bad">{error}</span>}
              {readOnly && "Future day — plan only"}
            </div>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-9 gap-1">
          {HABITS.map((h) => (
            <div key={h.key} title={h.label} className="text-center">
              <div
                className={`h-1.5 rounded-full transition ${habits[h.key] ? "pop" : ""}`}
                style={{ background: habits[h.key] ? color : "rgba(255,255,255,0.07)" }}
              />
              <div className={`mt-1.5 font-mono text-[9px] tracking-wider ${habits[h.key] ? "text-white" : "text-mute/60"}`}>{h.code}</div>
            </div>
          ))}
        </div>
        {score === 9 && !readOnly && celebrate && (
          <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center">
            <div className="perfect display text-7xl text-white md:text-9xl">perfect.</div>
          </div>
        )}
      </div>

      {/* toggles */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Toggle on={!!log.acv} onClick={() => setBool("acv")} label="ACV" disabled={readOnly} />
        <Toggle on={!!log.creatine} onClick={() => setBool("creatine")} label="Creatine 5 g" disabled={readOnly} />
        <Toggle on={!!log.magnesium} onClick={() => setBool("magnesium")} label="Magnesium" disabled={readOnly} />
        <Toggle on={!!log.electrolytes} onClick={() => setBool("electrolytes")} label="Electrolytes" disabled={readOnly} />
        <Toggle on={!!log.window_kept} onClick={() => setBool("window_kept")} label={fast} disabled={readOnly} />
        <Toggle
          on={!!log.lift_done}
          onClick={() => setBool("lift_done")}
          label={plan.liftPlanned ? `${plan.lift.split(/[ (·—]/)[0]} done` : "Bonus lift"}
          disabled={readOnly}
          big={plan.liftPlanned}
        />
        <Toggle on={!!log.meal_prep} onClick={() => setBool("meal_prep")} label="Meal prep" disabled={readOnly} />
      </div>

      {/* numbers */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Num label="Weight" unit="kg" value={text.weight} onChange={(v) => setNum("weight", v)} disabled={readOnly} decimal />
        <Num
          label="Steps"
          unit={`/ ${STEP_GOAL.toLocaleString()}`}
          value={text.steps}
          onChange={(v) => setNum("steps", v)}
          disabled={readOnly}
          ok={habits.steps}
        />
        <Num
          label="Protein"
          unit={`/ ${plan.macros.protein} g`}
          value={text.protein}
          onChange={(v) => setNum("protein", v)}
          disabled={readOnly}
          ok={habits.protein}
        />
        <Num
          label="Calories"
          unit={`/ ${plan.macros.kcal.toLocaleString()}`}
          value={text.kcal}
          onChange={(v) => setNum("kcal", v)}
          disabled={readOnly}
          ok={habits.diet}
        />
        <Num
          label="Net carbs"
          unit={plan.keto ? "≤ 30 g" : `~${plan.macros.carbs} g`}
          value={text.net_carbs}
          onChange={(v) => setNum("net_carbs", v)}
          disabled={readOnly}
          ok={plan.keto ? log.net_carbs != null && log.net_carbs <= 30 : undefined}
        />
        <Num label="Sleep" unit="h" value={text.sleep_h} onChange={(v) => setNum("sleep_h", v)} disabled={readOnly} decimal ok={habits.sleep} />
      </div>

      {/* run */}
      <div className="rounded-2xl border border-white/[0.06] bg-panel/80 p-3 md:p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="label">run {plan.km ? `· plan ${plan.km} km` : ""}</span>
          {run.pts > 0 && <span className="font-bold text-gem">+{run.pts} XP</span>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Num label="Km" value={text.run_km} onChange={(v) => setNum("run_km", v)} disabled={readOnly} decimal ok={run.done || undefined} />
          <Num label="Time" unit="h:mm:ss" value={text.run_time} onChange={setRunTime} disabled={readOnly} textMode />
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
            <div className="text-[11px] text-mute">Pace</div>
            <div className="mt-1 text-lg font-bold tabular-nums">{pace ? `${pace}` : "—"}</div>
          </div>
        </div>
      </div>

      {/* energy + notes */}
      <div className="rounded-2xl border border-white/[0.06] bg-panel/80 p-3 md:p-4">
        <div className="label mb-3 flex justify-between"><span>energy</span><span className="normal-case tracking-normal">1 empty · 5 strong</span></div>
        <div className="grid grid-cols-5 gap-2">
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
                className={`rounded-xl py-2.5 font-mono text-lg font-bold transition ${on ? "bg-white text-ink" : "border border-white/[0.06] bg-white/[0.02] text-mute hover:text-white"}`}
              >
                {e}
              </button>
            );
          })}
        </div>
        <textarea
          disabled={readOnly}
          value={text.notes}
          onChange={(e) => {
            const v = e.target.value;
            setText((t) => ({ ...t, notes: v }));
            setLog((l) => ({ ...l, notes: v }));
            queue({ notes: v });
          }}
          placeholder="Notes — how the run felt, what you ate out, anything"
          rows={2}
          className="mt-3 w-full resize-none rounded-xl border border-white/[0.06] bg-black/30 p-3 font-mono text-sm outline-none placeholder:text-mute/60 focus:ring-2 focus:ring-gem"
        />
      </div>
    </div>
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
    sleep_h: s(l.sleep_h),
    run_km: s(l.run_km),
    run_time: l.run_seconds ? fmtDuration(l.run_seconds, l.run_seconds >= 3600) : "",
    notes: l.notes ?? "",
  };
}

function Toggle({
  on,
  onClick,
  label,
  disabled,
  big,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  disabled?: boolean;
  big?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition active:scale-[0.98] ${
        on ? "border-white/30 bg-white/[0.07] text-white" : `border-white/[0.06] bg-panel/80 text-white/70 hover:border-white/15 ${big ? "border-white/20" : ""}`
      }`}
    >
      <span
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-[5px] border transition ${on ? "pop border-go bg-go text-ink" : "border-white/25"}`}
      >
        {on && (
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        )}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}

function Num({
  label,
  unit,
  value,
  onChange,
  disabled,
  decimal,
  ok,
  textMode,
}: {
  label: string;
  unit?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  decimal?: boolean;
  ok?: boolean;
  textMode?: boolean;
}) {
  const border = ok === true ? "border-go" : ok === false && value !== "" ? "border-warn" : "border-white/[0.06]";
  return (
    <label className={`block rounded-xl border bg-panel/80 px-3 py-2 ${border}`}>
      <div className="flex justify-between text-[11px] text-mute">
        <span>{label}</span>
        {unit && <span>{unit}</span>}
      </div>
      <input
        disabled={disabled}
        value={value}
        inputMode={textMode ? "text" : decimal ? "decimal" : "numeric"}
        onChange={(e) => onChange(e.target.value)}
        placeholder="—"
        className="mt-1 w-full bg-transparent text-xl font-black tabular-nums tracking-tight outline-none placeholder:text-mute/40"
      />
    </label>
  );
}
