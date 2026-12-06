import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanPicks, dayMenu, defaultPicks, sauceFor, weekPrep } from "../src/lib/prep.ts";
import { MAINS, SIDES } from "../src/lib/recipes.ts";
import { searchFoods } from "../src/lib/foods.ts";
import { dateRange } from "../src/lib/dates.ts";

test("every keto day stays under its carb cap and lands near its calories and protein", () => {
  for (const d of dateRange("2026-12-06", "2027-02-26")) {
    for (const sauce of ["tahini", "tomato"] as const) {
      const m = dayMenu(d, { a: "butter-chicken", b: `kofta-${sauce}`, side: "salad" });
      assert.ok(m.target.cap != null && m.totals.net <= m.target.cap, `${d} ${sauce}: ${m.totals.net} g > ${m.target.cap}`);
      assert.ok(Math.abs(m.totals.kcal - m.target.kcal) <= 150, `${d} ${sauce}: ${m.totals.kcal} vs ${m.target.kcal}`);
      assert.ok(m.totals.protein >= m.target.protein - 10, `${d} ${sauce}: protein ${m.totals.protein}`);
    }
  }
});

test("default = his two dishes, sauce by week, no fish", () => {
  assert.equal(sauceFor(2), "tahini");
  assert.equal(sauceFor(3), "tomato");
  assert.deepEqual(defaultPicks(3), { a: "butter-chicken", b: "kofta-tomato", side: "salad" });
  const m = dayMenu("2026-12-15", defaultPicks(3));
  const foods = m.meals.flatMap((x) => x.lines.map((l) => l.food));
  assert.ok(foods.includes("chicken") && foods.includes("beef") && foods.includes("cream"));
  assert.ok(!foods.includes("tahini") && !foods.includes("tuna"));
});

test("a calorie change from the check-in moves the menu", () => {
  const a = dayMenu("2026-12-15", defaultPicks(2));
  const b = dayMenu("2026-12-15", defaultPicks(2), -200);
  assert.equal(b.target.kcal, a.target.kcal - 200);
  assert.ok(b.totals.kcal < a.totals.kcal);
});

test("carb days get rice; Ramadan meals are iftar and suhoor", () => {
  const m = dayMenu("2027-03-03", defaultPicks(13));
  assert.equal(m.meals[0].name, "Iftar");
  assert.ok(m.meals.flatMap((x) => x.lines).some((l) => l.food === "rice"));
});

test("shopping list rounds to what you can buy", () => {
  const w = weekPrep("2026-12-12", defaultPicks(2));
  assert.equal(w.days.length, 7);
  const chicken = w.shop.find((s) => s.name === "Chicken breast")!;
  assert.match(chicken.qty, /^\d+\.(0|5) kg$/);
  assert.ok(w.shop.some((s) => s.name === "Tahini"));
});

test("food search finds by name and note", () => {
  assert.equal(searchFoods("labneh")[0].id, "labneh");
  assert.ok(searchFoods("bread").some((f) => f.id === "fattoush"));
});

test("any two mains + side: never over the carb cap without saying so", () => {
  for (const a of MAINS) for (const b of MAINS) for (const side of SIDES) {
    if (a.id === b.id) continue;
    for (const d of ["2027-01-12", "2027-01-14", "2027-01-15"]) {
      const m = dayMenu(d, { a: a.id, b: b.id, side: side.id });
      if (m.totals.net > (m.target.cap ?? 99)) assert.ok(m.warn.length, `${a.id}+${b.id}+${side.id} ${d}`);
      assert.ok(m.totals.protein >= m.target.protein - 20, `${a.id}+${b.id} protein ${m.totals.protein}`);
    }
  }
});

test("picks are cleaned: unknown recipes fall back to the defaults", () => {
  assert.deepEqual(cleanPicks({ a: "lobster", b: "tawook", side: "zahra" }, 2), { a: "butter-chicken", b: "tawook", side: "zahra" });
  assert.deepEqual(cleanPicks(null, 3), defaultPicks(3));
});
