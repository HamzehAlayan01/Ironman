"use client";
import { useState, useTransition } from "react";
import { newCalendarKey, saveSettings } from "@/app/actions";
import { ReplanButton } from "@/components/Replan";
import { KEYWORD_ORDER, type CalendarKeywords, type Settings } from "@/lib/types";

const WORD_LABELS: Record<keyof CalendarKeywords, [string, string]> = {
  commute: ["Commute", "used instead of the assumed commute; the Wednesday run home replaces it"],
  lecture: ["Lecture", "lifts finish 30 min before it; once any is in your calendar, Sun/Tue isn't assumed any more"],
  lift: ["Your gym session", "counts as that day's lift — nothing added; push/pull/legs/arms in the title is checked against the plan (push or pull counts as an upper day)"],
  run: ["Your run", "counts as that day's run — nothing added"],
  work: ["Work", "your real hours (first start → last end) instead of 9 h from your usual start"],
};

const input =
  "w-full rounded-xl bg-panel2 px-3 py-2.5 text-base font-semibold outline-none placeholder:text-mute/50 focus:ring-2 focus:ring-gem";
const btn = "rounded-xl bg-gem px-4 py-2.5 text-sm font-bold text-ink active:scale-95 disabled:opacity-50";
const ghost = "rounded-xl border border-white/10 px-4 py-2.5 text-sm font-bold text-white/85 active:scale-95 disabled:opacity-50";

export function CalendarSetup({
  settings,
  script,
  synced,
  latest,
}: {
  settings: Settings;
  script: string | null;
  synced: string | null;
  latest: number;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [f, setF] = useState({
    work_start: settings.work_start,
    commute_min: String(settings.commute_min),
    calendar_script_url: settings.calendar_script_url ?? "",
  });
  const [words, setWords] = useState<Record<keyof CalendarKeywords, string>>(
    Object.fromEntries(KEYWORD_ORDER.map((k) => [k, settings.calendar_keywords[k].join(", ")])) as Record<keyof CalendarKeywords, string>,
  );
  const connected = !!(settings.calendar_key && settings.calendar_script_url);
  const warnings = (settings.calendar_warnings ?? "").split("\n").filter(Boolean);

  const act = (fn: () => Promise<{ ok: true } | { ok: false; error: string }>, ok = "Saved") =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: ok } : { ok: false, text: r.error });
    });

  async function copy() {
    if (!script) return;
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setMsg({ ok: false, text: "Couldn't copy — open the preview below and copy it by hand." });
    }
  }

  const step = (n: number, done: boolean, title: string, body: React.ReactNode) => (
    <li className="flex gap-3">
      <span
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[11px] font-bold ${
          done ? "border-gem/60 bg-gem/15 text-gem" : "border-white/15 text-mute"
        }`}
      >
        {done ? "✓" : n}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-sm font-semibold text-white/90">{title}</div>
        {body}
      </div>
    </li>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[12px] text-fog">
          {connected ? (synced ? `last planned ${synced}` : "connected — not planned yet") : "not connected"}
        </span>
        {connected && <ReplanButton />}
      </div>
      {connected && settings.calendar_synced_at && (settings.calendar_script_version ?? 0) < latest && (
        <p className="rounded-xl border border-xp/30 bg-xp/5 p-3 font-mono text-[11px] leading-relaxed text-xp">
          Script update: you&apos;re on v{settings.calendar_script_version ?? "0"}, latest is v{latest}. Copy the script again,
          paste over Code.gs, Save, then Deploy → Manage deployments → ✏ → Version: New version → Deploy. What changed is in
          AppScript.MD.
        </p>
      )}
      {warnings.length > 0 && (
        <ul className="space-y-1 rounded-xl border border-warn/30 bg-warn/5 p-3 font-mono text-[11px] text-warn">
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[11px] text-mute">Usual work start</span>
          <input value={f.work_start} onChange={(e) => setF({ ...f, work_start: e.target.value })} placeholder="09:00" className={input} />
        </label>
        <label className="block">
          <span className="text-[11px] text-mute">Commute (min)</span>
          <input inputMode="numeric" value={f.commute_min} onChange={(e) => setF({ ...f, commute_min: e.target.value })} className={input} />
        </label>
      </div>
      <p className="text-[11px] leading-relaxed text-mute">
        Days with no Work block in your calendar are assumed Sun–Thu, 9 hours, starting 7:00–11:00 (nearest your usual
        start; earlier if that&apos;s what makes a lift or the run home fit). Without Lecture blocks, Sun/Tue 6:30–9:30 is
        assumed.
      </p>

      <details className="rounded-xl border border-white/[0.06] p-3" open={!connected}>
        <summary className="cursor-pointer text-sm font-semibold text-white/90">Calendar words</summary>
        <p className="mt-2 text-[11px] leading-relaxed text-mute">
          The script matches event titles against these words inside Google — whole words, any case, any order of other
          words around them (&quot;Gym Pull&quot;, &quot;Qafza Lecture · React L4&quot;). Checked top to bottom, first match
          wins; anything else (&quot;Qafza preparation&quot;, a movie) is just busy. Separate with commas; Arabic works too.
          Changing these needs no re-paste.
        </p>
        <div className="mt-3 space-y-2.5">
          {KEYWORD_ORDER.map((k) => (
            <label key={k} className="block">
              <span className="text-[11px] text-white/80">{WORD_LABELS[k][0]}</span>
              <span className="text-[11px] text-mute"> — {WORD_LABELS[k][1]}</span>
              <input value={words[k]} onChange={(e) => setWords({ ...words, [k]: e.target.value })} className={`${input} mt-1 font-mono text-sm`} />
            </label>
          ))}
        </div>
      </details>

      <ol className="space-y-4">
        {step(
          1,
          !!settings.calendar_key,
          "Create a key",
          <button
            type="button"
            className={settings.calendar_key ? ghost : btn}
            disabled={pending}
            onClick={() => {
              if (settings.calendar_key && !confirm("A new key disconnects the script until you paste it again. Continue?")) return;
              act(newCalendarKey, "Key created");
            }}
          >
            {settings.calendar_key ? "New key" : "Create key"}
          </button>,
        )}
        {step(
          2,
          false,
          "Copy the script into your Google account",
          <>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={!script} onClick={copy}>
                {copied ? "Copied" : "Copy script"}
              </button>
              <a href="https://script.google.com/home/projects/create" target="_blank" rel="noreferrer" className={ghost}>
                Open Apps Script ↗
              </a>
            </div>
            <p className="text-[11px] leading-relaxed text-mute">
              Sign in with <b className="text-white/80">your</b> Google account → replace everything in Code.gs with the
              script → Save → pick <span className="font-mono">setup</span> in the toolbar → Run → allow access (Google warns
              it&apos;s unverified because it&apos;s your own script: Advanced → Go to project). It creates a &quot;Road to
              42K&quot; calendar, plans this week, and re-plans every Saturday at 6 AM.
            </p>
            {script && (
              <details className="text-[11px] text-mute">
                <summary className="cursor-pointer text-white/70">preview</summary>
                <pre className="mt-2 max-h-64 overflow-auto rounded-xl bg-black/50 p-3 font-mono text-[10px] leading-relaxed text-fog">{script}</pre>
              </details>
            )}
          </>,
        )}
        {step(
          3,
          !!settings.calendar_script_url,
          "Deploy it so the re-plan button can reach it",
          <>
            <p className="text-[11px] leading-relaxed text-mute">
              Deploy → New deployment → ⚙ Web app → Execute as <b className="text-white/80">Me</b> · Who has access{" "}
              <b className="text-white/80">Anyone</b> → Deploy → copy the URL ending in /exec. (It only answers to your key.)
            </p>
            <input
              value={f.calendar_script_url}
              onChange={(e) => setF({ ...f, calendar_script_url: e.target.value })}
              placeholder="https://script.google.com/macros/s/…/exec"
              className={`${input} font-mono text-xs`}
            />
          </>,
        )}
      </ol>

      <div className="flex items-center justify-between gap-2">
        {msg ? <span className={`text-xs ${msg.ok ? "text-go" : "text-bad"}`}>{msg.text}</span> : <span />}
        <button
          type="button"
          className={btn}
          disabled={pending}
          onClick={() =>
            act(() =>
              saveSettings({
                work_start: f.work_start,
                commute_min: Number(f.commute_min),
                calendar_script_url: f.calendar_script_url,
                calendar_keywords: Object.fromEntries(
                  KEYWORD_ORDER.map((k) => [k, words[k].split(",").map((x) => x.trim()).filter(Boolean)]),
                ) as CalendarKeywords,
              }),
            )
          }
        >
          Save
        </button>
      </div>
    </div>
  );
}
