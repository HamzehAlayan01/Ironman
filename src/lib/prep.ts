// Saturday meal prep, from what he actually cooks (6 Dec): butter chicken (chicken breast, cooking cream, tomato paste)
// and his mom's kofta, tahini one week, tomato the next. Mid budget: chicken, beef, eggs, labneh, cheese — no fish.
// Each day: the two dishes, then the cheap fillers that close the gap to the day's protein and calories.

import { addDays, dateRange, type ISODate } from "./dates.ts";
import { byId, type Food } from "./foods.ts";
import { kcalDeltaFor, planFor, type DayPlan, type KcalStep } from "./plan.ts";

export type Sauce = "tahini" | "tomato";
export type Line = { food: string; name: string; grams: number; amount: string; kcal: number; protein: number; fat: number; net: number };
export type Meal = { name: string; lines: Line[] };
export type Totals = { kcal: number; protein: number; fat: number; net: number };
export type DayMenu = {
  date: ISODate;
  dayName: string;
  dayType: string;
  target: { kcal: number; protein: number; carbs: number; cap: number | null };
  meals: Meal[];
  totals: Totals;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

function line(id: string, grams: number, amount?: string): Line {
  const f: Food = byId(id);
  const k = grams / f.grams;
  return {
    food: id,
    name: f.name.replace(/ \(raw\)$/, ""),
    grams,
    amount: amount ?? `${Math.round(grams)} g`,
    kcal: Math.round(f.kcal * k),
    protein: r1(f.protein * k),
    fat: r1(f.fat * k),
    net: r1(f.net * k),
  };
}

export function totals(lines: Line[]): Totals {
  return lines.reduce((a, l) => ({ kcal: a.kcal + l.kcal, protein: r1(a.protein + l.protein), fat: r1(a.fat + l.fat), net: r1(a.net + l.net) }), {
    kcal: 0,
    protein: 0,
    fat: 0,
    net: 0,
  });
}

/** One day's portion of each dish (one box). */
export const BUTTER_CHICKEN = { chicken: 350, cream: 100, paste: 25 };
export const KOFTA = { beef: 250, onion: 40, tahini: 30, tomatoPaste: 20, tomato: 120 };

/** The sauce alternates by plan week: even weeks tahini, odd weeks tomato. */
export function sauceFor(week: number): Sauce {
  return week % 2 === 0 ? "tahini" : "tomato";
}

/**
 * A day's menu. `kcalDelta` is any calorie change he accepted at a Saturday check-in.
 * Keto days stop at the carb cap; carb days (from 27 Feb) get rice for the carbs.
 */
export function dayMenu(d: ISODate, sauce: Sauce, kcalDelta = 0): DayMenu {
  const p: DayPlan = planFor(d);
  const keto = p.keto;
  const target = { kcal: p.macros.kcal + kcalDelta, protein: p.macros.protein, carbs: p.macros.carbs, cap: p.carbCap };
  const ramadan = p.ramadan;

  const bc: Line[] = [
    line("chicken", BUTTER_CHICKEN.chicken),
    line("cream", BUTTER_CHICKEN.cream, `${BUTTER_CHICKEN.cream} ml`),
    line("paste", BUTTER_CHICKEN.paste),
  ];
  const kofta: Line[] = [
    line("beef", KOFTA.beef),
    line("onion", KOFTA.onion),
    ...(sauce === "tahini" ? [line("tahini", KOFTA.tahini, "2 tbsp")] : [line("paste", KOFTA.tomatoPaste), line("tomato", KOFTA.tomato, "1 tomato")]),
  ];
  const salad = () => [line("lettuce", 100, "2 cups"), line("cucumber", 100, "½ cucumber")];
  const m1: Meal = { name: ramadan ? "Iftar" : "Meal 1", lines: [...bc, ...salad()] };
  const m2: Meal = { name: ramadan ? "Suhoor" : "Meal 2", lines: [...kofta, ...salad()] };
  const extra: Meal = { name: ramadan ? "Between" : "Shake + extras", lines: [] };
  const all = () => totals([...m1.lines, ...m2.lines, ...extra.lines]);

  // protein first: a shake, then eggs, then labneh
  if (all().protein < target.protein - 10) extra.lines.push(line("whey", 30, "1 scoop"));
  let eggs = 0;
  while (all().protein < target.protein - 5 && eggs < 4) eggs++, (extra.lines = extra.lines.filter((l) => l.food !== "egg")), extra.lines.push(line("egg", 50 * eggs, `${eggs} eggs`));

  // keto: leave room under the cap for the fillers — on a tight day the cucumbers go first
  if (keto && target.cap != null && all().net > target.cap - 5) {
    for (const m of [m1, m2]) m.lines = m.lines.filter((l) => l.food !== "cucumber");
  }

  // carbs back (27 Feb on): rice for the carbs, half with each meal
  if (!keto && target.carbs > all().net + 10) {
    const need = target.carbs - all().net;
    const g = Math.round(((need / byId("rice").net) * byId("rice").grams) / 2 / 10) * 10;
    m1.lines.push(line("rice", g, `${g} g cooked`));
    m2.lines.push(line("rice", g, `${g} g cooked`));
  }

  // then calories: olive oil on the salads, cheese, labneh, walnuts — stop near the target, never past the carb cap
  const fillers: [string, number, (n: number) => string, number][] = [
    ["oil", 14, (n) => `${n} tbsp`, 4],
    ["cheddar", 30, (n) => `${30 * n} g`, 3],
    ["labneh", 50, (n) => `${2 * n} tbsp`, 2],
    ...(keto ? ([["walnuts", 28, (n: number) => (n === 1 ? "a handful" : `${n} handfuls`), 2]] as [string, number, (n: number) => string, number][]) : []),
  ];
  for (const [id, g, label, max] of fillers) {
    const f = byId(id);
    const kcal = f.kcal * (g / f.grams);
    const net = f.net * (g / f.grams);
    let n = 0;
    while (n < max && all().kcal + kcal <= target.kcal + 60) {
      if (keto && target.cap != null && net > 0 && all().net + net > target.cap - 0.5) break;
      n++;
      extra.lines = extra.lines.filter((l) => l.food !== id);
      extra.lines.push(line(id, g * n, label(n)));
    }
  }

  const meals = [m1, m2, extra].filter((m) => m.lines.length);
  return { date: d, dayName: p.dayName, dayType: p.dayType, target, meals, totals: all() };
}

export type ShopItem = { name: string; qty: string; note?: string; group: "meat" | "dairy" | "veg" | "pantry" };

/** The week's boxes, what to buy, and how to split the cooking (cooked chicken/beef keep ~3–4 days in the fridge). */
export function weekPrep(start: ISODate, sauce: Sauce, steps: KcalStep[] = []) {
  const days = dateRange(start, addDays(start, 6)).map((d) => dayMenu(d, sauce, kcalDeltaFor(d, steps)));
  const sum = (id: string) => days.reduce((a, d) => a + d.meals.flatMap((m) => m.lines).filter((l) => l.food === id).reduce((x, l) => x + l.grams, 0), 0);
  const kg = (g: number) => `${Math.max(0.5, Math.ceil(g / 500) * 0.5).toFixed(1)} kg`;
  const n = days.length;
  const shop = ([
    { group: "meat", name: "Chicken breast", qty: kg(sum("chicken")), note: `${BUTTER_CHICKEN.chicken} g a day` },
    { group: "meat", name: "Ground beef (for kofta)", qty: kg(sum("beef")), note: "or let mom's kofta cover it" },
    { group: "dairy", name: "Cooking cream", qty: `${Math.ceil(sum("cream") / 200)} × 200 ml` },
    { group: "dairy", name: "Eggs", qty: sum("egg") / 50 > 18 ? "1 tray (30)" : `${Math.ceil(sum("egg") / 50 / 6) * 6} eggs` },
    { group: "dairy", name: "Labneh", qty: sum("labneh") ? `${Math.ceil(sum("labneh") / 500)} × 500 g` : "—" },
    { group: "dairy", name: "Yellow cheese (cheddar/akkawi)", qty: sum("cheddar") ? `${Math.ceil(sum("cheddar") / 50) * 50} g` : "—" },
    { group: "veg", name: "Lettuce", qty: `${Math.ceil(sum("lettuce") / 400)} heads` },
    { group: "veg", name: "Cucumbers", qty: sum("cucumber") ? kg(sum("cucumber")) : "—" },
    { group: "veg", name: "Onions", qty: `${Math.ceil(sum("onion") / 110)} medium` },
    { group: "veg", name: "Parsley", qty: "1 bunch", note: "for the kofta" },
    ...(sauce === "tomato" ? [{ group: "veg" as const, name: "Tomatoes", qty: `${Math.ceil(sum("tomato") / 120)}` }] : [{ group: "veg" as const, name: "Lemons", qty: "2", note: "for the tahini" }]),
    { group: "pantry", name: "Tomato paste", qty: `${Math.ceil(sum("paste") / 135)} small can${Math.ceil(sum("paste") / 135) > 1 ? "s" : ""}`, note: "~135 g each" },
    ...(sauce === "tahini" ? [{ group: "pantry" as const, name: "Tahini", qty: "1 jar", note: `uses ~${Math.round(sum("tahini"))} g — check the cupboard first` }] : []),
    ...(sum("walnuts") ? [{ group: "pantry" as const, name: "Walnuts", qty: `${Math.ceil(sum("walnuts") / 50) * 50} g` }] : []),
    { group: "pantry", name: "Olive oil", qty: `~${Math.round(sum("oil") / 14)} tbsp this week`, note: "check the bottle" },
    { group: "pantry", name: "Whey", qty: `${Math.round(sum("whey") / 30)} scoops`, note: "check the tub" },
    { group: "pantry", name: "Spices", qty: "check", note: "garam masala or curry, paprika, cumin, garlic, salt, 7-spice for kofta" },
    ...(sum("rice") ? [{ group: "pantry" as const, name: "Rice", qty: `${Math.ceil(sum("rice") / 3 / 100) * 100} g dry`, note: "cooked weight ≈ 3× dry" }] : []),
  ] as ShopItem[]).filter((x) => x.qty !== "—");
  const boxes = { bc: n, kofta: n };
  const split = { fridge: Math.min(4, n), freezer: Math.max(0, n - 4) };
  return { days, shop, boxes, split };
}
