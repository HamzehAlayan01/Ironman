"use client";

import { useState, useTransition } from "react";
import { addStrength, claimReward, deleteStrength, saveCheckin, saveSettings, signOut } from "@/app/actions";
import { fmtDuration, fmtShort, parseDuration, type ISODate } from "@/lib/dates";
import { e1rm } from "@/lib/game";
import { LIFTS, type CheckIn, type Settings, type StrengthLog } from "@/lib/types";
import { MOTION_KEY, readMotion, readScene, savePref, SCENE_KEY, type MotionPref } from "./Backdrop";
import { useEffect } from "react";

const input =
  "w-full rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2.5 text-base font-semibold outline-none placeholder:text-mute/50 focus:border-white/40";
const btn = "rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-gem active:scale-95 disabled:opacity-50";

function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  function run(fn: () => Promise<{ ok: true } | { ok: false; error: string }>, okText = "Saved") {
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error });
    });
  }
  const note = msg && <p className={`text-xs ${msg.ok ? "text-go" : "text-bad"}`}>{msg.text}</p>;
  return { pending, run, note };
}

export function ClaimButton({ id }: { id: string }) {
  const { pending, run, note } = useAction();
  return (
    <div className="text-right">
      <button className={btn} disabled={pending} onClick={() => run(() => claimReward(id), "Claimed. Enjoy it.")}>
        Claim
      </button>
      {note}
    </div>
  );
}

export function JarPaid({ owed, paid }: { owed: number; paid: number }) {
  const { pending, run, note } = useAction();
  if (owed <= paid) return null;
  return (
    <div className="text-right">
      <button className={btn} disabled={pending} onClick={() => run(() => saveSettings({ jar_paid: owed }), "Marked paid")}>
        Mark {owed - paid} JD paid
      </button>
      {note}
    </div>
  );
}

export function StrengthForm({ today }: { today: ISODate }) {
  const { pending, run, note } = useAction();
  const [lift, setLift] = useState<string>(LIFTS[0]);
  return (
    <form
      action={(fd) => run(() => addStrength(fd), "Logged")}
      className="space-y-2"
    >
      <div className="grid grid-cols-2 gap-2">
        <select name="lift" value={lift} onChange={(e) => setLift(e.target.value)} className={input}>
          {LIFTS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <input name="date" type="date" defaultValue={today} className={input} />
        <input name="kg" inputMode="decimal" placeholder={lift === "Pull-ups" ? "+kg (0)" : "kg"} className={input} />
        <input name="reps" inputMode="numeric" placeholder="reps" required className={input} />
      </div>
      <div className="flex items-center justify-between">
        {note ?? <span className="text-xs text-mute">Top set only — heaviest working set.</span>}
        <button className={btn} disabled={pending}>
          Add set
        </button>
      </div>
    </form>
  );
}

export function StrengthList({ logs }: { logs: StrengthLog[] }) {
  const { pending, run } = useAction();
  const recent = [...logs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 15);
  if (!recent.length) return null;
  return (
    <ul className="mt-3 divide-y divide-line text-sm">
      {recent.map((s) => (
        <li key={s.id} className="flex items-center justify-between py-1.5">
          <span>
            <span className="text-mute">{fmtShort(s.date)}</span> · {s.lift}
          </span>
          <span className="flex items-center gap-3 tabular-nums">
            {s.kg} × {s.reps} <span className="text-xs text-mute">≈{e1rm(s.lift, s.kg, s.reps)}</span>
            <button
              disabled={pending}
              onClick={() => run(() => deleteStrength(s.id), "Deleted")}
              className="text-mute hover:text-bad"
              aria-label="Delete"
            >
              ✕
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function CheckinForm({ today, checkins }: { today: ISODate; checkins: CheckIn[] }) {
  const { pending, run, note } = useAction();
  return (
    <>
      <form action={(fd) => run(() => saveCheckin(fd))} className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <input name="date" type="date" defaultValue={today} className={`${input} col-span-3`} />
          <input name="waist_cm" inputMode="decimal" placeholder="Waist cm" className={input} />
          <input name="body_fat" inputMode="decimal" placeholder="Body fat %" className={input} />
          <input name="notes" placeholder="Note" className={input} />
        </div>
        <div className="flex items-center justify-between">
          {note ?? <span className="text-xs text-mute">Every 2nd Saturday. Take photos too.</span>}
          <button className={btn} disabled={pending}>
            Save check-in
          </button>
        </div>
      </form>
      {checkins.length > 0 && (
        <ul className="mt-3 divide-y divide-line text-sm">
          {[...checkins].reverse().map((c) => (
            <li key={c.date} className="flex justify-between py-1.5">
              <span className="text-mute">{fmtShort(c.date)}</span>
              <span className="tabular-nums">
                {c.waist_cm != null ? `${c.waist_cm} cm` : "—"} · {c.body_fat != null ? `${c.body_fat}%` : "—"}
                {c.notes ? ` · ${c.notes}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function SettingsForm({ settings }: { settings: Settings }) {
  const { pending, run, note } = useAction();
  const [s, setS] = useState({
    start_weight: String(settings.start_weight),
    goal_weight: String(settings.goal_weight),
    goal_pace: fmtDuration(settings.goal_pace_s),
    telegram_chat_id: settings.telegram_chat_id ?? "",
    jar_long_run: String(settings.jar_long_run),
    jar_meal_prep: String(settings.jar_meal_prep),
    jar_double_miss: String(settings.jar_double_miss),
    jar_mode: settings.jar_mode,
    why_text: settings.why_text ?? "",
    identity: settings.identity ?? "",
    bundle: settings.bundle ?? "",
  });
  const field = (k: keyof typeof s, label: string, mode: "decimal" | "text" = "decimal") => (
    <label className="block">
      <span className="text-[11px] text-mute">{label}</span>
      <input inputMode={mode} value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} className={input} />
    </label>
  );
  return (
    <form
      action={() =>
        run(() =>
          saveSettings({
            start_weight: Number(s.start_weight),
            goal_weight: Number(s.goal_weight),
            goal_pace_s: parseDuration(s.goal_pace) ?? settings.goal_pace_s,
            telegram_chat_id: s.telegram_chat_id,
            jar_long_run: Number(s.jar_long_run),
            jar_meal_prep: Number(s.jar_meal_prep),
            jar_double_miss: Number(s.jar_double_miss),
            jar_mode: s.jar_mode,
            why_text: s.why_text,
            identity: s.identity,
            bundle: s.bundle,
          }),
        )
      }
      className="space-y-2"
    >
      <div className="grid grid-cols-3 gap-2">
        {field("start_weight", "Start kg")}
        {field("goal_weight", "Goal kg")}
        {field("goal_pace", "Race pace /km", "text")}
        {field("jar_long_run", "Jar: long run JD")}
        {field("jar_meal_prep", "Jar: meal prep JD")}
        {field("jar_double_miss", "Jar: 2× miss JD")}
      </div>
      <div className="space-y-2 pt-2">
        <div className="label">the mind part</div>
        <label className="block">
          <span className="text-[11px] text-mute">Identity — finish the sentence &quot;I am…&quot; (shown on Today)</span>
          <input value={s.identity} onChange={(e) => setS({ ...s, identity: e.target.value })} placeholder="a runner who doesn't skip Fridays" className={input} />
        </label>
        <label className="block">
          <span className="text-[11px] text-mute">Your why (shown when a day slips or energy is low)</span>
          <textarea
            value={s.why_text}
            onChange={(e) => setS({ ...s, why_text: e.target.value })}
            rows={2}
            placeholder="Why this matters to you — in your words"
            className={`${input} resize-none`}
          />
        </label>
        <label className="block">
          <span className="text-[11px] text-mute">Only during runs and lifts (temptation bundle)</span>
          <input value={s.bundle} onChange={(e) => setS({ ...s, bundle: e.target.value })} placeholder="that one podcast / audiobook / album" className={input} />
        </label>
      </div>
      <div className="space-y-2 pt-2">
        <div className="label">the jar pays in</div>
        <div className="grid grid-cols-2 gap-2">
          {(["xp", "jd"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setS({ ...s, jar_mode: m })}
              className={`rounded-xl border p-3 text-left text-sm font-bold ${s.jar_mode === m ? "border-white/50 bg-white/[0.08]" : "border-white/[0.06]"}`}
            >
              {m === "xp" ? "XP (no money)" : "Money (JD)"}
            </button>
          ))}
        </div>
      </div>
      {field("telegram_chat_id", "Telegram chat id (for reminders)", "text")}
      <div className="flex items-center justify-between">
        {note ?? <span />}
        <button className={btn} disabled={pending}>
          Save settings
        </button>
      </div>
    </form>
  );
}

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button className="w-full rounded-xl border border-white/10 py-2.5 font-mono text-xs uppercase tracking-widest text-mute hover:text-white">sign out</button>
    </form>
  );
}

export function BackgroundPicker({ scenes }: { scenes: { id: string; name: string; how: string; unlocked: boolean }[] }) {
  const [motion, setMotion] = useState<MotionPref>("on");
  const [scene, setScene] = useState("night");
  useEffect(() => {
    setMotion(readMotion());
    setScene(readScene());
  }, []);
  const opts: { id: MotionPref; label: string; note: string }[] = [
    { id: "on", label: "Moving", note: "the road drifts past" },
    { id: "still", label: "Still", note: "one frame, no animation" },
    { id: "off", label: "Off", note: "plain dark gradient" },
  ];
  const chip = (active: boolean, locked = false) =>
    `rounded-xl border p-3 text-left transition ${
      locked ? "cursor-not-allowed border-white/[0.04] opacity-40" : active ? "border-white/50 bg-white/[0.08]" : "border-white/[0.06] hover:border-white/20"
    }`;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {scenes.map((sc) => (
          <button
            key={sc.id}
            type="button"
            disabled={!sc.unlocked}
            onClick={() => {
              setScene(sc.id);
              savePref(SCENE_KEY, sc.id);
            }}
            className={chip(scene === sc.id, !sc.unlocked)}
          >
            <div className="text-sm font-bold">{sc.name}</div>
            <div className="text-[11px] leading-tight text-mute">{sc.unlocked ? "unlocked" : sc.how}</div>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {opts.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => {
              setMotion(o.id);
              savePref(MOTION_KEY, o.id);
            }}
            className={chip(motion === o.id)}
          >
            <div className="text-sm font-bold">{o.label}</div>
            <div className="text-[11px] leading-tight text-mute">{o.note}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
