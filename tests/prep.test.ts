import { test } from "node:test";
import assert from "node:assert/strict";
import { dayMenu, sauceFor, weekPrep } from "../src/lib/prep.ts";
import { searchFoods } from "../src/lib/foods.ts";
import { dateRange } from "../src/lib/dates.ts";

test("every keto day stays under its carb cap and lands near its calories and protein", () => {
  for (const d of dateRange("2026-12-06", "2027-02-26")) {
    for (const sauce of ["tahini", "tomato"] as const) {
      const m = dayMenu(d, sauce);
      assert.ok(m.target.cap != null && m.totals.net <= m.target.cap, `${d} ${sauce}: ${m.totals.net} g > ${m.target.cap}`);
      assert.ok(Math.abs(m.totals.kcal - m.target.kcal) <= 150, `${d} ${sauce}: ${m.totals.kcal} vs ${m.target.kcal}`);
      assert.ok(m.totals.protein >= m.target.protein - 10, `${d} ${sauce}: protein ${m.totals.protein}`);
    }
  }
});

test("only his two dishes, sauce by week, no fish", () => {
  assert.equal(sauceFor(2), "tahini");
  assert.equal(sauceFor(3), "tomato");
  const m = dayMenu("2026-12-15", "tomato");
  const foods = m.meals.flatMap((x) => x.lines.map((l) => l.food));
  assert.ok(foods.includes("chicken") && foods.includes("beef") && foods.includes("cream"));
  assert.ok(!foods.includes("tahini") && !foods.includes("tuna"));
});

test("a calorie change from the check-in moves the menu", () => {
  const a = dayMenu("2026-12-15", "tahini");
  const b = dayMenu("2026-12-15", "tahini", -200);
  assert.equal(b.target.kcal, a.target.kcal - 200);
  assert.ok(b.totals.kcal < a.totals.kcal);
});

test("carb days get rice; Ramadan meals are iftar and suhoor", () => {
  const m = dayMenu("2027-03-03", "tomato");
  assert.equal(m.meals[0].name, "Iftar");
  assert.ok(m.meals.flatMap((x) => x.lines).some((l) => l.food === "rice"));
});

test("shopping list rounds to what you can buy", () => {
  const w = weekPrep("2026-12-12", "tahini");
  assert.equal(w.days.length, 7);
  const chicken = w.shop.find((s) => s.name === "Chicken breast")!;
  assert.match(chicken.qty, /^\d+\.(0|5) kg$/);
  assert.ok(w.shop.some((s) => s.name === "Tahini"));
});

test("food search finds by name and note", () => {
  assert.equal(searchFoods("labneh")[0].id, "labneh");
  assert.ok(searchFoods("bread").some((f) => f.id === "fattoush"));
});
