import { test } from "node:test";
import assert from "node:assert/strict";
import { searchFoods } from "../src/lib/foods.ts";

test("food search finds by name and note", () => {
  assert.equal(searchFoods("labneh")[0].id, "labneh");
  assert.ok(searchFoods("bread").some((f) => f.id === "fattoush"));
});
