// Saturday meal prep. He picks two mains and a side from the recipe book (recipes.ts); by default his own butter
// chicken + his mom's kofta, tahini one week, tomato the next. Mid budget: chicken, beef, eggs, dairy — no fish.
// Each day: one box of each main + the side, then cheap extras close the gap to the day's protein and calories.

import { addDays, dateRange, type ISODate } from "./dates.ts";
import { byId, type Food } from "./foods.ts";
import { kcalDeltaFor, planFor, type DayPlan, type KcalStep } from "./plan.ts";
import { MAINS, recipe, SIDES, type Ing } from "./recipes.ts";

export type Sauce = "tahini" | "tomato";
export type Picks = { a: string; b: string; side: string };
export type Line = { food: string; name: string; grams: number; amount: string; kcal: number; protein: number; fat: number; net: number; drop?: boolean; side?: boolean };
export type Meal = { name: string; dish: string; lines: Line[] };
export type Totals = { kcal: number; protein: number; fat: number; net: number };
export type DayMenu = {
  date: ISODate;
  dayName: string;
  dayType: string;
  target: { kcal: number; protein: number; carbs: number; cap: number | null };
  meals: Meal[];
  totals: Totals;
  warn: string[];
};

const r1 = (n: number) => Math.round(n * 10) / 10;

function line(id: string, grams: number, amount?: string, drop?: boolean): Line {
  const f: Food = byId(id);
  const k = grams / f.grams;
  return {
    food: id,
    name: f.name.replace(/ \(.*\)$/, "").replace(/, (boneless|canned).*$/, ""),
    grams,
    amount: amount ?? `${Math.round(grams)} g`,
    kcal: Math.round(f.kcal * k),
    protein: r1(f.protein * k),
    fat: r1(f.fat * k),
    net: r1(f.net * k),
    drop,
  };
}
const fromIng = (g: Ing) => line(g.food, g.grams, g.amount, g.drop);

export function totals(lines: Line[]): Totals {
  return lines.reduce((a, l) => ({ kcal: a.kcal + l.kcal, protein: r1(a.protein + l.protein), fat: r1(a.fat + l.fat), net: r1(a.net + l.net) }), {
    kcal: 0,
    protein: 0,
    fat: 0,
    net: 0,
  });
}

/** The kofta sauce alternates by plan week: even weeks tahini, odd weeks tomato. */
export function sauceFor(week: number): Sauce {
  return week % 2 === 0 ? "tahini" : "tomato";
}

export function defaultPicks(week: number): Picks {
  return { a: "butter-chicken", b: `kofta-${sauceFor(week)}`, side: "salad" };
}

/** Only known recipe ids get through; anything else falls back to the default. */
export function cleanPicks(p: unknown, week: number): Picks {
  const d = defaultPicks(week);
  const o = (p ?? {}) as Record<string, unknown>;
  const main = (x: unknown, f: string) => (typeof x === "string" && MAINS.some((r) => r.id === x) ? x : f);
  const side = typeof o.side === "string" && SIDES.some((r) => r.id === o.side) ? (o.side as string) : d.side;
  return { a: main(o.a, d.a), b: main(o.b, d.b), side };
}

/** A day's menu. `kcalDelta` is any calorie change he accepted at a Saturday check-in. */
export function dayMenu(d: ISODate, picks: Picks, kcalDelta = 0): DayMenu {
  const p: DayPlan = planFor(d);
  const keto = p.keto;
  const target = { kcal: p.macros.kcal + kcalDelta, protein: p.macros.protein, carbs: p.macros.carbs, cap: p.carbCap };
  const cap = keto ? target.cap : null;
  const ra = recipe(picks.a);
  const rb = recipe(picks.b);
  const side = recipe(picks.side);

  const sideLines = () => side.ings.map((g) => ({ ...fromIng(g), side: true }));
  const m1: Meal = { name: p.ramadan ? "Iftar" : "Meal 1", dish: ra.name, lines: [...ra.ings.map(fromIng), ...sideLines()] };
  const m2: Meal = { name: p.ramadan ? "Suhoor" : "Meal 2", dish: rb.name, lines: [...rb.ings.map(fromIng), ...sideLines()] };
  const extra: Meal = { name: p.ramadan ? "Between" : "Shake + extras", dish: "", lines: [] };
  const all = () => totals([...m1.lines, ...m2.lines, ...extra.lines]);
  const warn: string[] = [];

  // keto: leave room under the cap for the extras — on a tight day the droppable veg goes first
  if (cap != null && all().net > cap - 5) for (const m of [m1, m2]) m.lines = m.lines.filter((l) => !l.drop);

  const set = (id: string, grams: number, amount: string) => {
    extra.lines = extra.lines.filter((l) => l.food !== id);
    if (grams > 0) extra.lines.push(line(id, grams, amount));
  };
  // protein first: a scoop, eggs, then a second scoop
  if (all().protein < target.protein - 10) set("whey", 30, "1 scoop");
  for (let e = 1; e <= 4 && all().protein < target.protein - 5; e++) set("egg", 50 * e, `${e} egg${e > 1 ? "s" : ""}`);
  if (all().protein < target.protein - 10) set("whey", 60, "2 scoops");
  if (all().protein < target.protein - 15) warn.push(`protein ${Math.round(target.protein - all().protein)} g short — pair a beef dish with a chicken one`);

  // still over the cap: the side goes with one box only, then with none
  for (const m of [m2, m1]) {
    if (cap == null || all().net <= cap) break;
    m.lines = m.lines.filter((l) => !l.side);
    warn.push(`side with ${m === m2 ? "one box only" : "neither box"} today, to stay under ${cap} g`);
  }

  // carbs back (27 Feb on): rice, half with each meal
  if (!keto && target.carbs > all().net + 10) {
    const rice = byId("rice");
    const g = Math.round((((target.carbs - all().net) / rice.net) * rice.grams) / 2 / 10) * 10;
    m1.lines.push(line("rice", g, `${g} g cooked`));
    m2.lines.push(line("rice", g, `${g} g cooked`));
  }

  // then calories: olive oil, cheese, labneh, walnuts — stop near the target, never past the carb cap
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
    for (let n = 1; n <= max && all().kcal + kcal <= target.kcal + 60; n++) {
      if (cap != null && net > 0 && all().net + net > cap - 0.5) break;
      set(id, g * n, label(n));
    }
  }

  const t = all();
  if (cap != null && t.net > cap) warn.unshift(`${Math.round(t.net)} g carbs — over the ${cap} g cap; pick a lighter side or main`);
  if (t.kcal > target.kcal + 150) warn.push(`${t.kcal - target.kcal} kcal over — a chicken main instead of one beef one fits better`);
  const meals = [m1, m2, extra].filter((m) => m.lines.length);
  return { date: d, dayName: p.dayName, dayType: p.dayType, target, meals, totals: t, warn };
}

export type ShopItem = { name: string; qty: string; note?: string; group: "meat" | "dairy" | "veg" | "pantry" };

const kg = (g: number) => `${Math.max(0.5, Math.ceil(g / 500) * 0.5).toFixed(1)} kg`;
const n = (g: number, per: number) => Math.max(1, Math.ceil(g / per));

/** How each food is bought. */
const SHOP: Record<string, { name: string; group: ShopItem["group"]; qty: (g: number) => string; note?: string }> = {
  chicken: { name: "Chicken breast", group: "meat", qty: kg },
  thigh: { name: "Chicken thighs, boneless", group: "meat", qty: kg },
  beef: { name: "Ground beef 80/20", group: "meat", qty: kg, note: "skip the kofta share if mom's making it" },
  cream: { name: "Cooking cream", group: "dairy", qty: (g) => `${n(g, 200)} × 200 ml` },
  egg: { name: "Eggs", group: "dairy", qty: (g) => (g / 50 > 18 ? "1 tray (30)" : `${Math.ceil(g / 50 / 6) * 6} eggs`) },
  labneh: { name: "Labneh", group: "dairy", qty: (g) => `${n(g, 500)} × 500 g` },
  cheddar: { name: "Yellow cheese (cheddar/akkawi)", group: "dairy", qty: (g) => `${Math.ceil(g / 50) * 50} g` },
  yogurt: { name: "Plain yogurt", group: "dairy", qty: (g) => (g <= 500 ? "1 small tub" : `${n(g, 500)} × 500 g`) },
  butter: { name: "Butter", group: "dairy", qty: () => "check the fridge" },
  lettuce: { name: "Lettuce / rocca", group: "veg", qty: (g) => `${n(g, 400)} heads` },
  cucumber: { name: "Cucumbers", group: "veg", qty: kg },
  onion: { name: "Onions", group: "veg", qty: (g) => `${n(g, 110)}` },
  tomato: { name: "Tomatoes", group: "veg", qty: (g) => `${n(g, 120)}` },
  pepper: { name: "Bell peppers", group: "veg", qty: (g) => `${n(g, 120)}` },
  zucchini: { name: "Kousa", group: "veg", qty: kg },
  mushroom: { name: "Mushrooms", group: "veg", qty: (g) => `${n(g, 250)} × 250 g` },
  cauli: { name: "Cauliflower", group: "veg", qty: (g) => `${n(g, 800)} head${n(g, 800) > 1 ? "s" : ""}` },
  pickles: { name: "Pickles", group: "pantry", qty: () => "1 jar" },
  paste: { name: "Tomato paste", group: "pantry", qty: (g) => `${n(g, 135)} small can${n(g, 135) > 1 ? "s" : ""}`, note: "~135 g each" },
  tahini: { name: "Tahini", group: "pantry", qty: () => "1 jar", note: "check the cupboard first" },
  garlicsauce: { name: "Toum (garlic sauce)", group: "pantry", qty: (g) => `${n(g, 250)} tub` },
  mayo: { name: "Mayonnaise", group: "pantry", qty: () => "check the jar" },
  almonds: { name: "Almonds", group: "pantry", qty: (g) => `${Math.ceil(g / 50) * 50} g` },
  walnuts: { name: "Walnuts", group: "pantry", qty: (g) => `${Math.ceil(g / 50) * 50} g` },
  oil: { name: "Olive oil", group: "pantry", qty: (g) => `~${Math.round(g / 14)} tbsp this week`, note: "check the bottle" },
  whey: { name: "Whey", group: "pantry", qty: (g) => `${Math.round(g / 30)} scoops`, note: "check the tub" },
  rice: { name: "Rice", group: "pantry", qty: (g) => `${Math.ceil(g / 3 / 100) * 100} g dry`, note: "cooked weight ≈ 3× dry" },
};

/** The week's boxes and what to buy. */
export function weekPrep(start: ISODate, picks: Picks, steps: KcalStep[] = []) {
  const days = dateRange(start, addDays(start, 6)).map((d) => dayMenu(d, picks, kcalDeltaFor(d, steps)));
  const grams = new Map<string, number>();
  for (const d of days) for (const m of d.meals) for (const l of m.lines) grams.set(l.food, (grams.get(l.food) ?? 0) + l.grams);
  const shop: ShopItem[] = [...grams.entries()]
    .filter(([id]) => SHOP[id])
    .map(([id, g]) => ({ group: SHOP[id].group, name: SHOP[id].name, qty: SHOP[id].qty(g), note: SHOP[id].note }));
  const free = [...new Set([picks.a, picks.b, picks.side].flatMap((id) => recipe(id).free))];
  shop.push({ group: "pantry", name: "Spices + fresh", qty: "check", note: free.join(", ") });
  const order = ["meat", "dairy", "veg", "pantry"];
  shop.sort((x, y) => order.indexOf(x.group) - order.indexOf(y.group));
  return { days, shop, grams: Object.fromEntries(grams) as Record<string, number> };
}
