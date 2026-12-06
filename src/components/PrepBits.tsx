"use client";

import { useEffect, useState, useTransition } from "react";
import { savePrepPicks } from "@/app/actions";
import { fmtShort } from "@/lib/dates";
import type { KcalStep } from "@/lib/plan";
import { weekPrep, type Picks } from "@/lib/prep";
import { boxMacros, MAINS, recipe, SIDES, type Recipe } from "@/lib/recipes";
import { byId } from "@/lib/foods";
import type { ShopItem } from "@/lib/prep";

const GROUPS: { id: ShopItem["group"]; label: string }[] = [
  { id: "meat", label: "butcher" },
  { id: "dairy", label: "dairy + eggs" },
  { id: "veg", label: "veg" },
  { id: "pantry", label: "cupboard" },
];

/** The week's shopping list. Ticks live on this phone only (a per-week convenience, nothing scored). */
export function ShopList({ items, week }: { items: ShopItem[]; week: string }) {
  const key = `r42k-shop-${week}`;
  const [got, setGot] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setGot(JSON.parse(localStorage.getItem(key) ?? "{}"));
    } catch {}
  }, [key]);
  const toggle = (name: string) => {
    const next = { ...got, [name]: !got[name] };
    setGot(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
  };
  const left = items.filter((i) => !got[i.name]).length;
  return (
    <div className="space-y-4">
      <p className="font-mono text-[11px] text-mute">{left ? `${left} to get` : "all in the basket"}</p>
      {GROUPS.map((g) => {
        const list = items.filter((i) => i.group === g.id);
        if (!list.length) return null;
        return (
          <div key={g.id}>
            <div className="label mb-1.5">{g.label}</div>
            <ul className="space-y-0.5">
              {list.map((i) => {
                const done = !!got[i.name];
                return (
                  <li key={i.name}>
                    <button type="button" onClick={() => toggle(i.name)} className="flex w-full items-start gap-3 rounded-lg px-1.5 py-1.5 text-left hover:bg-white/[0.03]">
                      <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition ${done ? "border-go bg-go" : "border-white/25"}`} />
                      <span className="flex-1">
                        <span className={`strike text-sm ${done ? "is-done text-mute" : "text-white/90"}`}>{i.name}</span>
                        {i.note && <span className="block font-mono text-[10px] text-mute">{i.note}</span>}
                      </span>
                      <span className={`shrink-0 font-mono text-[12px] tabular-nums ${done ? "text-mute" : "text-white"}`}>{i.qty}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- the planner (recipes → week → shop)


const FROM: Record<Recipe["from"], { label: string; color: string }> = {
  yours: { label: "yours", color: "#3ddc84" },
  mom: { label: "mom's", color: "#e8c07a" },
  new: { label: "new", color: "#9aa6d8" },
};
const amountKg = (g: number) => (g >= 1000 ? `${(Math.round(g / 50) * 50) / 1000} kg` : `${Math.round(g)} g`);

function Tag({ r }: { r: Recipe }) {
  const f = FROM[r.from];
  return (
    <span className="rounded-full border px-2 py-0.5 font-mono text-[10px]" style={{ borderColor: `${f.color}55`, color: f.color }}>
      {f.label}
    </span>
  );
}

function Picker({ label, value, options, onChange }: { label: string; value: string; options: Recipe[]; onChange: (id: string) => void }) {
  const m = boxMacros(recipe(value));
  return (
    <label className="block">
      <span className="label mb-1 block">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm font-semibold text-white focus:border-white/30 focus:outline-none"
      >
        {options.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
            {r.from === "yours" ? " · yours" : r.from === "mom" ? " · mom's" : ""}
          </option>
        ))}
      </select>
      <span className="mt-1 block font-mono text-[10px] text-mute">
        {m.kcal} kcal · P {m.protein} · C {m.net} a box
      </span>
    </label>
  );
}

export function PrepPlanner({ start, week, today, initial, steps, demo }: { start: string; week: number; today: string; initial: Picks; steps: KcalStep[]; demo: boolean }) {
  const [picks, setPicks] = useState<Picks>(initial);
  const [, startT] = useTransition();
  const { days, shop } = weekPrep(start, picks, steps);
  const n = days.length;
  const pick = (k: keyof Picks, id: string) => {
    const next = { ...picks, [k]: id };
    if (k === "a" && id === picks.b) next.b = picks.a; // no doubles: swap
    if (k === "b" && id === picks.a) next.a = picks.b;
    setPicks(next);
    if (!demo) startT(async () => void (await savePrepPicks(start, next)));
  };
  const warnDays = days.filter((d) => d.warn.length);
  const cook = [...new Set([picks.a, picks.b, picks.side])].map(recipe);
  const ramadan = days.some((d) => d.meals[0]?.name === "Iftar");

  return (
    <>
      <section className="rounded-2xl border border-white/15 bg-black/50 p-4 md:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="label">this week</h2>
          <span className="font-mono text-[11px] text-mute">{n} of each</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Picker label={ramadan ? "iftar box" : "box 1"} value={picks.a} options={MAINS} onChange={(id) => pick("a", id)} />
          <Picker label={ramadan ? "suhoor box" : "box 2"} value={picks.b} options={MAINS} onChange={(id) => pick("b", id)} />
          <Picker label="side, with both" value={picks.side} options={SIDES} onChange={(id) => pick("side", id)} />
        </div>
        {warnDays.length > 0 && (
          <p className="mt-3 font-mono text-[11px] text-warn">
            {warnDays.length === n ? "every day" : `${warnDays.map((d) => d.dayName).join(", ")}`}: {warnDays[0].warn[0]}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start">
        <div className="space-y-4">
          <section className="rounded-2xl border border-white/[0.06] bg-panel/80 p-4 md:p-5">
            <h2 className="label mb-3">the shop</h2>
            <ShopList items={shop} week={`${start}-${picks.a}-${picks.b}-${picks.side}`} />
          </section>

          <section className="rounded-2xl border border-white/[0.06] bg-panel/80 p-4 md:p-5">
            <h2 className="label mb-3">cook · saturday</h2>
            <div className="space-y-5 text-sm leading-relaxed text-white/85">
              {cook.map((r) => (
                <div key={r.id}>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="font-bold text-white">
                      {r.name} · {n} {r.kind === "side" ? "sides" : "boxes"}
                    </span>
                    <span className="font-mono text-[10px] text-mute">{r.minutes} min</span>
                  </div>
                  <p className="font-mono text-[12px] text-fog">
                    {r.ings.map((g) => `${g.food === "cream" ? `${Math.round(g.grams * n)} ml` : amountKg(g.grams * n)} ${recipeName(g.food)}`).join(" · ")}
                  </p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 marker:text-mute">
                    {r.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                    {r.kind === "main" && <li>Split into {n} boxes.</li>}
                  </ol>
                  {r.tip && <p className="mt-1 font-mono text-[11px] text-mute">{r.tip}</p>}
                </div>
              ))}
              <p className="border-t border-white/[0.06] pt-3 font-mono text-[11px] text-mute">
                cooked meat keeps 3–4 days in the fridge · freeze the last 3 boxes, move them down Tuesday night
              </p>
            </div>
          </section>
        </div>

        <div className="space-y-3">
          <p className="font-mono text-[11px] text-mute">
            {ramadan ? "iftar + suhoor + a shake between" : "two boxes + a shake"} · extras close the gap to protein and calories · approximate —
            MacroFactor stays the exact count
          </p>
          {days.map((d) => {
            const isToday = d.date === today;
            return (
              <details key={d.date} open={isToday} className={`rounded-2xl border bg-panel/80 ${isToday ? "border-white/30" : "border-white/[0.06]"}`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
                  <span>
                    <span className="font-bold text-white">{d.dayName}</span> <span className="font-mono text-[11px] text-mute">{fmtShort(d.date)}</span>
                    <span className="block font-mono text-[11px] text-fog">{d.dayType}</span>
                  </span>
                  <span className="text-right font-mono text-[11px] tabular-nums text-fog">
                    <span className="text-white">{d.totals.kcal.toLocaleString()}</span> / {d.target.kcal.toLocaleString()} kcal
                    <span className="block">
                      P {Math.round(d.totals.protein)} · C{" "}
                      <span className={d.target.cap != null && d.totals.net > d.target.cap ? "text-bad" : ""}>{Math.round(d.totals.net)}</span>
                      {d.target.cap != null ? `/${d.target.cap}` : ""} · F {Math.round(d.totals.fat)}
                    </span>
                  </span>
                </summary>
                <div className="space-y-3 border-t border-white/[0.06] px-4 pb-4 pt-3">
                  {d.meals.map((m) => (
                    <div key={m.name}>
                      <div className="label mb-1">
                        {m.name}
                        {m.dish && <span className="normal-case tracking-normal text-fog"> · {m.dish}</span>}
                      </div>
                      <ul className="space-y-0.5 text-sm">
                        {m.lines.map((l) => (
                          <li key={l.food + l.amount + (l.side ? "s" : "")} className="flex justify-between gap-3">
                            <span className={l.side ? "text-white/60" : "text-white/85"}>
                              {l.name} <span className="font-mono text-[11px] text-mute">{l.amount}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-mute">
                              {l.kcal} · P {Math.round(l.protein)}
                              {l.net >= 1 ? ` · C ${Math.round(l.net)}` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {d.warn.map((w) => (
                    <p key={w} className="font-mono text-[11px] text-warn">
                      {w}
                    </p>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      </div>

      <section>
        <h2 className="label mb-3 pt-2">the recipe book · {MAINS.length} mains · {SIDES.length} sides</h2>
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...MAINS, ...SIDES].map((r) => {
            const m = boxMacros(r);
            const inA = picks.a === r.id;
            const inB = picks.b === r.id;
            const inS = picks.side === r.id;
            return (
              <details key={r.id} className={`group rounded-2xl border bg-panel/80 ${inA || inB || inS ? "border-white/30" : "border-white/[0.06]"}`}>
                <summary className="cursor-pointer list-none p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold leading-snug text-white">{r.name}</span>
                    <Tag r={r} />
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-fog">
                    {r.kind === "side" ? "side · " : ""}
                    {r.minutes} min · {m.kcal} kcal · P {m.protein} · <span className={m.net > 8 ? "text-warn" : "text-go"}>C {m.net}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2" onClick={(e) => e.preventDefault()}>
                    {r.kind === "main" ? (
                      <>
                        <button type="button" onClick={() => pick("a", r.id)} className={`rounded-full px-3 py-1 text-xs ${inA ? "bg-white font-bold text-ink" : "border border-white/15 text-white/80 hover:bg-white/5"}`}>
                          {inA ? "box 1 ✓" : "box 1"}
                        </button>
                        <button type="button" onClick={() => pick("b", r.id)} className={`rounded-full px-3 py-1 text-xs ${inB ? "bg-white font-bold text-ink" : "border border-white/15 text-white/80 hover:bg-white/5"}`}>
                          {inB ? "box 2 ✓" : "box 2"}
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => pick("side", r.id)} className={`rounded-full px-3 py-1 text-xs ${inS ? "bg-white font-bold text-ink" : "border border-white/15 text-white/80 hover:bg-white/5"}`}>
                        {inS ? "side ✓" : "use as side"}
                      </button>
                    )}
                    <span className="ml-auto self-center font-mono text-[10px] text-mute group-open:hidden">recipe ↓</span>
                  </div>
                </summary>
                <div className="border-t border-white/[0.06] px-4 pb-4 pt-3 text-sm">
                  <div className="label mb-1">one box</div>
                  <ul className="mb-3 space-y-0.5 text-white/85">
                    {r.ings.map((g) => (
                      <li key={g.food}>
                        {g.amount} {recipeName(g.food)}
                        {g.drop && <span className="font-mono text-[10px] text-mute"> · dropped on tight carb days</span>}
                      </li>
                    ))}
                    <li className="font-mono text-[11px] text-mute">+ {r.free.join(", ")}</li>
                  </ul>
                  <ol className="list-decimal space-y-1 pl-5 text-white/85 marker:text-mute">
                    {r.steps.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ol>
                  {r.tip && <p className="mt-2 font-mono text-[11px] text-mute">{r.tip}</p>}
                </div>
              </details>
            );
          })}
        </div>
      </section>
    </>
  );
}

const NAMES: Record<string, string> = { chicken: "chicken breast", beef: "ground beef 80/20", thigh: "chicken thighs", garlicsauce: "toum", paste: "tomato paste", cauli: "cauliflower", zucchini: "kousa" };
const recipeName = (food: string) => NAMES[food] ?? byId(food).name.replace(/ \(.*\)$/, "").replace(/ \/.*$/, "").toLowerCase();
