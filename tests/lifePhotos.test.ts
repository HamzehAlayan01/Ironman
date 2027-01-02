import { test } from "node:test";
import assert from "node:assert/strict";
import { byDay, coverOf, daysWithPictures, isMonth, lastOf, monthWeeks, reel, shiftMonth, type LifePhoto } from "../src/lib/lifePhotos.ts";

const P = (id: string, date: string, created: string, cover = false): LifePhoto => ({ id, date, url: id, thumb: id, caption: null, cover, created });

test("life pictures: the day's cover is the starred one, else the first", () => {
  const ps = [P("b", "2027-01-02", "2"), P("a", "2027-01-02", "1"), P("c", "2027-01-03", "1")];
  const days = byDay(ps);
  assert.deepEqual(days.get("2027-01-02")!.map((p) => p.id), ["a", "b"]);
  assert.equal(coverOf(days.get("2027-01-02")!)!.id, "a");
  assert.equal(coverOf([P("a", "2027-01-02", "1"), P("b", "2027-01-02", "2", true)])!.id, "b");
  assert.equal(coverOf([]), null);
});

test("life pictures: the reel steps day by day, cover first, inside the range", () => {
  const ps = [P("a", "2027-01-02", "1"), P("b", "2027-01-02", "2", true), P("c", "2027-01-05", "1"), P("d", "2027-01-09", "1")];
  assert.deepEqual(reel(ps, "2027-01-01", "2027-01-07").map((p) => p.id), ["b", "a", "c"]);
  assert.equal(daysWithPictures(ps, "2027-01-01", "2027-01-31"), 3);
  assert.equal(daysWithPictures(ps, "2027-01-03", "2027-01-08"), 1);
});

test("life pictures: months run in Sat → Fri weeks", () => {
  assert.ok(isMonth("2027-01") && !isMonth("2027-13") && !isMonth("2027-1"));
  assert.equal(lastOf("2027-02"), "2027-02-28");
  assert.equal(lastOf("2028-02"), "2028-02-29");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  const w = monthWeeks("2027-01"); // 1 Jan 2027 is a Friday
  assert.deepEqual(w[0], [null, null, null, null, null, null, "2027-01-01"]);
  assert.deepEqual(w[1][0], "2027-01-02");
  assert.ok(w.every((r) => r.length === 7));
  assert.equal(w.flat().filter(Boolean).length, 31);
});
