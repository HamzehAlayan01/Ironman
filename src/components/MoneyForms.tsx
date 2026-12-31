"use client";

import { useOptimistic, useState, useTransition } from "react";
import {
  addCasual,
  addIncome,
  applySplit,
  deleteJar,
  deleteLine,
  deleteMove,
  deleteMoves,
  moveJar,
  payBills,
  reopenJar,
  saveJar,
  saveLine,
  saveMoneySettings,
  saveToJar,
  spendFromJar,
} from "@/app/money/actions";
import { carCheck, GROUPS, jd, type Jar, type Line, type MoneySettings } from "@/lib/money";

export const mInput =
  "w-full rounded-xl border border-cream/10 bg-black/25 px-3 py-2.5 text-base font-semibold text-cream outline-none placeholder:text-cream/30 focus:border-rust/60";
export const mBtn = "rounded-xl bg-cream px-4 py-2.5 text-sm font-bold text-moss2 transition hover:bg-leaf active:scale-95 disabled:opacity-50";
const ghost = "rounded-xl border border-cream/15 px-3 py-2 text-xs font-bold text-cream/80 transition hover:border-cream/40 hover:text-cream disabled:opacity-50";
const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 font-mono text-xs transition active:scale-95 ${on ? "border-rust bg-rust text-moss2" : "border-cream/15 text-cream/70 hover:border-cream/40"}`;

type R = { ok: true } | { ok: false; error: string };

function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  function run(fn: () => Promise<R>, okText = "Saved", after?: () => void) {
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error });
      if (r.ok) {
        after?.();
        try {
          navigator.vibrate?.(12);
        } catch {}
      }
    });
  }
  const note = msg && <p className={`font-mono text-xs ${msg.ok ? "text-[#a9c79a]" : "text-leaf"}`}>{msg.text}</p>;
  return { pending, run, note };
}

// ------------------------------------------------------------------ the week

const AMOUNTS = [1, 2, 3, 5, 10];
const WHAT = ["coffee", "food out", "snack", "taxi", "treat", "gift"];

export function CasualLog({ left }: { left: number }) {
  const { pending, run, note } = useAction();
  const [amount, setAmount] = useState("");
  const [what, setWhat] = useState<string | null>(null);
  const [yesterday, setYesterday] = useState(false);
  const value = Number(amount);
  const ok = Number.isFinite(value) && value > 0;
  const day = () => {
    if (!yesterday) return undefined;
    const d = new Date(Date.now() + 3 * 3600_000 - 86_400_000); // Amman is UTC+3 all year
    return d.toISOString().slice(0, 10);
  };
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        run(() => addCasual(value, what, day()), `${jd(value)} JD logged · ${jd(left - value)} left`, () => {
          setAmount("");
          setWhat(null);
          setYesterday(false);
        });
      }}
    >
      <div className="flex gap-2">
        <input
          className={`${mInput} text-2xl tabular-nums`}
          inputMode="decimal"
          placeholder="JD"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(",", "."))}
          aria-label="amount in JD"
        />
        <button className={mBtn} disabled={pending || !ok}>
          spend
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {AMOUNTS.map((a) => (
          <button type="button" key={a} className={chip(Number(amount) === a)} onClick={() => setAmount(String(a))}>
            {a}
          </button>
        ))}
        <span className="mx-1 w-px self-stretch bg-cream/10" />
        {WHAT.map((w) => (
          <button type="button" key={w} className={chip(what === w)} onClick={() => setWhat(what === w ? null : w)}>
            {w}
          </button>
        ))}
        <button type="button" className={chip(yesterday)} onClick={() => setYesterday(!yesterday)}>
          yesterday
        </button>
      </div>
      {note}
    </form>
  );
}

export function DeleteMove({ id, label = "×" }: { id: string; label?: string }) {
  const { pending, run } = useAction();
  return (
    <button
      className="rounded-md px-2 py-1 font-mono text-xs text-cream/40 transition hover:text-leaf disabled:opacity-40"
      disabled={pending}
      onClick={() => run(() => deleteMove(id), "Removed")}
      aria-label="remove"
    >
      {label}
    </button>
  );
}

type BillItem = { id: string; name: string; amount: number; every: number; paidId: string | null };

function Tick({ state, onClick, label }: { state: "on" | "off" | "some"; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`grid size-6 shrink-0 place-items-center rounded-md border transition active:scale-90 ${
        state === "on" ? "border-[#a9c79a] bg-[#a9c79a] text-moss2" : state === "some" ? "border-[#a9c79a]/70 text-[#a9c79a]" : "border-cream/25 hover:border-cream/60"
      }`}
    >
      {state === "on" && (
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
          <path d="M3 8.5 6.5 12 13 4.5" />
        </svg>
      )}
      {state === "some" && <span className="h-0.5 w-2.5 rounded bg-current" />}
    </button>
  );
}

/** One bucket of the month (bills, subscriptions…): tick it all at once, or open it and tick lines. Ticks show instantly. */
export function BillBucket({ name, color, items }: { name: string; color: string; items: BillItem[] }) {
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();
  const [paid, setPaid] = useOptimistic(
    items.map((i) => !!i.paidId),
    (_: boolean[], next: boolean[]) => next,
  );
  const [err, setErr] = useState<string | null>(null);
  const n = paid.filter(Boolean).length;
  const total = items.reduce((a, i) => a + i.amount, 0);
  const left = items.reduce((a, i, k) => a + (paid[k] ? 0 : i.amount), 0);
  const done = (r: R) => setErr(r.ok ? null : r.error);
  const all = () =>
    start(async () => {
      if (n === items.length) {
        setPaid(items.map(() => false));
        done(await deleteMoves(items.flatMap((i) => (i.paidId ? [i.paidId] : []))));
      } else {
        setPaid(items.map(() => true));
        done(await payBills(items.filter((i) => !i.paidId).map((i) => ({ line_id: i.id, amount: i.amount }))));
      }
      try {
        navigator.vibrate?.(12);
      } catch {}
    });
  const one = (k: number) =>
    start(async () => {
      const it = items[k];
      setPaid(paid.map((v, j) => (j === k ? !v : v)));
      done(it.paidId ? await deleteMoves([it.paidId]) : await payBills([{ line_id: it.id, amount: it.amount }]));
    });
  return (
    <li className="py-2.5">
      <div className="flex items-center gap-3">
        <Tick state={n === items.length ? "on" : n > 0 ? "some" : "off"} onClick={all} label={`tick all ${name}`} />
        <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />
          <span className={`truncate text-sm ${n === items.length ? "text-cream/45" : "text-cream/90"}`}>{name}</span>
          <span className="font-mono text-[11px] text-cream/40">
            {n}/{items.length}
          </span>
          <span className={`ml-auto font-mono text-sm tabular-nums ${n === items.length ? "text-cream/40" : "text-cream/85"}`}>
            {n > 0 && n < items.length ? `${jd(left)} of ${jd(total)}` : jd(total)}
          </span>
          <svg viewBox="0 0 16 16" className={`size-3.5 shrink-0 text-cream/40 transition ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      </div>
      {open && (
        <ul className="mt-2 space-y-1 border-l border-cream/10 pl-4 ml-3">
          {items.map((i, k) => (
            <li key={i.id} className="flex items-center gap-3 py-1">
              <Tick state={paid[k] ? "on" : "off"} onClick={() => one(k)} label={paid[k] ? `${i.name}: mark unpaid` : `${i.name}: mark paid`} />
              <span className={`min-w-0 flex-1 truncate text-sm ${paid[k] ? "text-cream/40 line-through decoration-cream/30" : "text-cream/80"}`}>{i.name}</span>
              {i.every > 1 && <span className="font-mono text-[10px] text-cream/35">every {i.every} mo</span>}
              <span className="font-mono text-xs tabular-nums text-cream/70">{jd(i.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {err && <p className="mt-1 font-mono text-xs text-leaf">{err}</p>}
    </li>
  );
}

/** "I moved it": records the payday transfer into each jar. */
export function TransferDone({ tag, items, total }: { tag: string; items: { jar_id: string; amount: number }[]; total: number }) {
  const { pending, run, note } = useAction();
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {note}
      <button className={mBtn} disabled={pending} onClick={() => run(() => applySplit(items, tag), `${jd(total)} JD in the jars`)}>
        I transferred {jd(total)} JD
      </button>
    </div>
  );
}

/** Put money into jars: payday, extra income, or last week's leftover. Amounts are suggestions — change any. */
export function SplitForm({
  tag,
  total,
  options,
  action = "into the jars",
  dismissId,
}: {
  tag: string;
  total: number;
  options: { id: string; name: string; suggest: number; hint?: string }[];
  action?: string;
  dismissId?: string;
}) {
  const { pending, run, note } = useAction();
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(options.map((o) => [o.id, o.suggest ? String(o.suggest) : ""])));
  const [all, setAll] = useState(false);
  const sum = Math.round(options.reduce((a, o) => a + (Number(vals[o.id]) || 0), 0) * 100) / 100;
  const shown = all ? options : options.filter((o) => o.suggest > 0);
  return (
    <div className="space-y-3">
      <ul className="space-y-1.5">
        {shown.map((o) => (
          <li key={o.id} className="flex items-center gap-3">
            <span className="min-w-0 flex-1 truncate text-sm text-cream/85">
              {o.name}
              {o.hint && <span className="ml-2 font-mono text-[11px] text-cream/40">{o.hint}</span>}
            </span>
            <input
              className={`${mInput} !w-24 !py-1.5 text-right tabular-nums`}
              inputMode="decimal"
              value={vals[o.id] ?? ""}
              placeholder="0"
              onChange={(e) => setVals({ ...vals, [o.id]: e.target.value.replace(",", ".") })}
              aria-label={o.name}
            />
          </li>
        ))}
      </ul>
      {!all && options.length > shown.length && (
        <button className="font-mono text-[11px] text-cream/50 underline-offset-4 hover:text-cream hover:underline" onClick={() => setAll(true)}>
          + other jars
        </button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`font-mono text-xs tabular-nums ${sum > total + 0.001 ? "text-leaf" : "text-cream/55"}`}>
          {jd(sum)} of {jd(total)} JD
        </span>
        <span className="flex gap-2">
          {dismissId && (
            <button className={ghost} disabled={pending} onClick={() => run(() => deleteMove(dismissId), "Removed")}>
              it didn&apos;t come
            </button>
          )}
          <button
            className={mBtn}
            disabled={pending || sum <= 0}
            onClick={() =>
              run(
                () => applySplit(options.map((o) => ({ jar_id: o.id, amount: Number(vals[o.id]) || 0 })), tag),
                `${jd(sum)} JD ${action}`,
              )
            }
          >
            {action}
          </button>
        </span>
      </div>
      {note}
    </div>
  );
}

// ------------------------------------------------------------------ jars

export function JarActions({ jar, balance, rewardNote, others = [] }: { jar: Jar; balance: number; rewardNote?: string | null; others?: { id: string; name: string }[] }) {
  const { pending, run, note } = useAction();
  const [add, setAdd] = useState("");
  const [mode, setMode] = useState<null | "edit" | "buy" | "delete" | "move">(null);
  const [out, setOut] = useState("");
  const [to, setTo] = useState<string>(others[0]?.id ?? "");
  if (jar.done_at) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-cream/45">bought · {jar.done_at}</span>
        <button className={ghost} disabled={pending} onClick={() => run(() => reopenJar(jar.id), "Reopened")}>
          reopen
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Number(add);
          if (v > 0) run(() => saveToJar(jar.id, v), `${jd(v)} JD in`, () => setAdd(""));
        }}
      >
        <input className={`${mInput} !py-1.5 tabular-nums`} inputMode="decimal" placeholder="add JD" value={add} onChange={(e) => setAdd(e.target.value.replace(",", "."))} />
        <button className={`${mBtn} !py-1.5`} disabled={pending || !(Number(add) > 0)}>
          add
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {balance > 0 && (
          <button className={ghost} onClick={() => setMode(mode === "move" ? null : "move")}>
            move / take out
          </button>
        )}
        {jar.kind === "goal" && (
          <button className={ghost} onClick={() => setMode(mode === "buy" ? null : "buy")}>
            bought it
          </button>
        )}
        <button className={ghost} onClick={() => setMode(mode === "edit" ? null : "edit")}>
          edit
        </button>
        <button className={ghost} onClick={() => setMode(mode === "delete" ? null : "delete")}>
          delete
        </button>
      </div>
      {mode === "move" && (
        <form
          className="space-y-2 rounded-xl border border-cream/10 bg-black/20 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            const v = Math.min(Number(out), balance);
            if (v > 0)
              run(() => moveJar(jar.id, to || null, v), to ? `${jd(v)} JD moved` : `${jd(v)} JD taken out`, () => {
                setOut("");
                setMode(null);
              });
          }}
        >
          <div className="flex gap-2">
            <input
              className={`${mInput} !w-28 !py-1.5 tabular-nums`}
              inputMode="decimal"
              placeholder={`max ${jd(balance)}`}
              value={out}
              onChange={(e) => setOut(e.target.value.replace(",", "."))}
              aria-label="amount to move"
            />
            <select className={`${mInput} !py-1.5`} value={to} onChange={(e) => setTo(e.target.value)} aria-label="move to">
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  → {o.name}
                </option>
              ))}
              <option value="">→ out, to spend</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button type="button" className="font-mono text-[11px] text-cream/50 hover:text-cream" onClick={() => setOut(String(balance))}>
              all {jd(balance)}
            </button>
            <button className={`${mBtn} !py-1.5`} disabled={pending || !(Number(out) > 0)}>
              {to ? "move" : "take out"}
            </button>
          </div>
        </form>
      )}
      {mode === "buy" && (
        <div className="space-y-2 rounded-xl border border-cream/10 bg-black/20 p-3 text-sm">
          {rewardNote && <p className="font-mono text-xs text-leaf">{rewardNote}</p>}
          <p className="text-cream/75">Takes {jd(balance)} JD out of this jar and closes it.</p>
          <button className={mBtn} disabled={pending} onClick={() => run(() => spendFromJar(jar.id, Math.max(0, balance), true), "Enjoy it.")}>
            yes, bought
          </button>
        </div>
      )}
      {mode === "delete" && (
        <div className="space-y-2 rounded-xl border border-cream/10 bg-black/20 p-3 text-sm">
          <p className="text-cream/75">Deletes the jar and its history{balance > 0 ? ` — move the ${jd(balance)} JD somewhere first` : ""}.</p>
          <button className={mBtn} disabled={pending} onClick={() => run(() => deleteJar(jar.id), "Deleted")}>
            delete it
          </button>
        </div>
      )}
      {mode === "edit" && <JarForm jar={jar} onDone={() => setMode(null)} />}
      {note}
    </div>
  );
}

const REWARD_LABEL: Record<string, string> = { shoes: "running shoes", kit: "GPS watch", jazzmaster: "Jazzmaster", bike: "road bike", cello: "cello" };

export function JarForm({ jar, onDone }: { jar?: Jar; onDone?: () => void }) {
  const { pending, run, note } = useAction();
  return (
    <form action={(fd) => run(() => saveJar(fd), jar ? "Saved" : "Jar added", onDone)} className="grid grid-cols-2 gap-2">
      {jar && <input type="hidden" name="id" value={jar.id} />}
      <label className="col-span-2 space-y-1">
        <span className="m-label">name</span>
        <input name="name" className={mInput} defaultValue={jar?.name} required maxLength={40} />
      </label>
      <label className="space-y-1">
        <span className="m-label">target JD</span>
        <input name="target" className={mInput} inputMode="decimal" defaultValue={jar?.target} required />
      </label>
      <label className="space-y-1">
        <span className="m-label">by</span>
        <input name="due" type="date" className={mInput} defaultValue={jar?.due ?? ""} />
      </label>
      <label className="space-y-1">
        <span className="m-label">kind</span>
        <select name="kind" className={mInput} defaultValue={jar?.kind ?? "goal"}>
          <option value="goal">goal</option>
          <option value="emergency">emergency fund</option>
        </select>
      </label>
      <label className="space-y-1">
        <span className="m-label">42k reward</span>
        <select name="reward" className={mInput} defaultValue={jar?.reward ?? ""}>
          <option value="">—</option>
          {Object.entries(REWARD_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="col-span-2 space-y-1">
        <span className="m-label">note</span>
        <input name="note" className={mInput} defaultValue={jar?.note ?? ""} maxLength={120} />
      </label>
      <label className="col-span-2 flex items-center gap-2 text-sm text-cream/80">
        <input type="checkbox" name="priority" defaultChecked={!!jar?.priority} className="size-4 accent-[#d9773d]" />
        priority — extra income and leftovers go here first
      </label>
      <div className="col-span-2 flex items-center justify-between gap-2">
        {note ?? <span />}
        <button className={mBtn} disabled={pending}>
          {jar ? "save" : "add jar"}
        </button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------------ the plan

export function LineRow({ line }: { line: Line }) {
  const [edit, setEdit] = useState(false);
  const per = line.amount / Math.max(1, line.every);
  return (
    <li className="py-2">
      <button className="flex w-full items-baseline gap-3 text-left" onClick={() => setEdit(!edit)}>
        <span className="min-w-0 flex-1 truncate text-sm text-cream/90">{line.name}</span>
        {line.every > 1 && (
          <span className="font-mono text-[11px] text-cream/40">
            {jd(line.amount)} / {line.every} mo
          </span>
        )}
        <span className="font-mono text-sm tabular-nums text-cream">{jd(per)}</span>
      </button>
      {edit && (
        <div className="mt-2">
          <LineForm line={line} onDone={() => setEdit(false)} />
        </div>
      )}
    </li>
  );
}

export function LineForm({ line, onDone }: { line?: Line; onDone?: () => void }) {
  const { pending, run, note } = useAction();
  return (
    <form action={(fd) => run(() => saveLine(fd), line ? "Saved" : "Added", onDone)} className="grid grid-cols-6 gap-2">
      {line && <input type="hidden" name="id" value={line.id} />}
      <input name="name" className={`${mInput} col-span-6 sm:col-span-2`} placeholder="name" defaultValue={line?.name} required maxLength={40} />
      <input name="amount" className={`${mInput} col-span-2 sm:col-span-1 tabular-nums`} placeholder="JD" inputMode="decimal" defaultValue={line?.amount} required />
      <select name="every" className={`${mInput} col-span-2 sm:col-span-1`} defaultValue={line?.every ?? 1} aria-label="every">
        {[1, 2, 3, 6, 12].map((n) => (
          <option key={n} value={n}>
            {n === 1 ? "monthly" : `every ${n} mo`}
          </option>
        ))}
      </select>
      <select name="grp" className={`${mInput} col-span-2`} defaultValue={line?.grp ?? "bills"} aria-label="group">
        {GROUPS.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>
      <div className="col-span-6 flex items-center justify-between gap-2">
        {line ? <DeleteLine id={line.id} /> : <span />}
        <span className="flex items-center gap-3">
          {note}
          <button className={mBtn} disabled={pending}>
            {line ? "save" : "add"}
          </button>
        </span>
      </div>
    </form>
  );
}

function DeleteLine({ id }: { id: string }) {
  const { pending, run } = useAction();
  const [sure, setSure] = useState(false);
  return (
    <button type="button" className={ghost} disabled={pending} onClick={() => (sure ? run(() => deleteLine(id), "Deleted") : setSure(true))}>
      {sure ? "sure? delete" : "delete"}
    </button>
  );
}

export function IncomeForm({ today }: { today: string }) {
  const { pending, run, note } = useAction();
  return (
    <form action={(fd) => run(() => addIncome(fd), "Added")} className="grid grid-cols-6 gap-2">
      <input name="note" className={`${mInput} col-span-6 sm:col-span-2`} placeholder="from (Qafza…)" maxLength={40} />
      <input name="amount" className={`${mInput} col-span-3 sm:col-span-1 tabular-nums`} placeholder="JD" inputMode="decimal" required />
      <input name="date" type="date" className={`${mInput} col-span-3 sm:col-span-2`} defaultValue={today} required />
      <button className={`${mBtn} col-span-6 sm:col-span-1`} disabled={pending}>
        add
      </button>
      {note && <div className="col-span-6">{note}</div>}
    </form>
  );
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function MoneySettingsForm({ s }: { s: MoneySettings }) {
  const { pending, run, note } = useAction();
  return (
    <form action={(fd) => run(() => saveMoneySettings(fd))} className="grid grid-cols-3 gap-2">
      <label className="space-y-1">
        <span className="m-label">payday</span>
        <input name="payday" type="number" min={1} max={28} className={mInput} defaultValue={s.payday} />
      </label>
      <label className="space-y-1">
        <span className="m-label">week JD</span>
        <input name="weekly" inputMode="decimal" className={mInput} defaultValue={s.weekly} />
      </label>
      <label className="space-y-1">
        <span className="m-label">week from</span>
        <select name="week_start" className={mInput} defaultValue={s.week_start}>
          {DAYS.map((d, i) => (
            <option key={d} value={i}>
              {d.slice(0, 3).toLowerCase()}
            </option>
          ))}
        </select>
      </label>
      <div className="col-span-3 flex items-center justify-end gap-3">
        {note}
        <button className={mBtn} disabled={pending}>
          save
        </button>
      </div>
    </form>
  );
}

/**
 * What owning a car costs a month, against the commute it replaces. Numbers are guesses to overwrite.
 * Electric / plug-in hybrid (his plan, 3 Dec): "charging" instead of fuel — ~17 fils/km at Jordan's EV tariff.
 */
export function CarCheck({ commute, free }: { commute: number; free: number }) {
  const [p, setP] = useState({ installment: 175, fuel: 20, insurance: 40, fees: 10, upkeep: 15 });
  const c = carCheck(p, commute, free);
  const field = (k: keyof typeof p, label: string) => (
    <label className="space-y-1">
      <span className="m-label">{label}</span>
      <input
        className={`${mInput} !py-1.5 tabular-nums`}
        inputMode="decimal"
        value={p[k]}
        onChange={(e) => setP({ ...p, [k]: Number(e.target.value.replace(",", ".")) || 0 })}
      />
    </label>
  );
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {field("installment", "installment")}
        {field("fuel", "charging")}
        {field("insurance", "insurance")}
        {field("fees", "licence/fees")}
        {field("upkeep", "upkeep")}
      </div>
      <div className="grid grid-cols-3 gap-2 font-mono text-xs">
        <div className="rounded-xl bg-black/20 p-3">
          <div className="text-cream/50">car / month</div>
          <div className="mt-1 text-lg font-bold tabular-nums text-cream">{jd(c.total)}</div>
        </div>
        <div className="rounded-xl bg-black/20 p-3">
          <div className="text-cream/50">vs commute {jd(commute)}</div>
          <div className="mt-1 text-lg font-bold tabular-nums text-leaf">+{jd(c.extra)}</div>
        </div>
        <div className="rounded-xl bg-black/20 p-3">
          <div className="text-cream/50">free after</div>
          <div className={`mt-1 text-lg font-bold tabular-nums ${c.freeAfter < 50 ? "text-leaf" : "text-[#a9c79a]"}`}>{jd(c.freeAfter)}</div>
        </div>
      </div>
      <p className="font-mono text-[11px] text-cream/45">
        {c.freeAfter < 50
          ? "With these numbers the car eats nearly everything the jars live on. Wait for a raise or steady extra income."
          : "The jars still breathe with these numbers."}{" "}
        Charging ≈ 17 fils/km at home (about 15–25 JD a month for a daily commute); a regular, non-plug-in hybrid still burns petrol — put its fuel here instead.
      </p>
    </div>
  );
}
