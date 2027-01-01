import { test } from "node:test";
import assert from "node:assert/strict";
import { allBars, bachStats, knownUpTo, SUITE_BARS, type BarRow } from "../src/lib/cello/bach.ts";

const R = (piece: BarRow["piece"], bar: number, learned_on: string, known = false): BarRow => ({ piece, bar, learned_on, known });

test("the suite is 216 bars in playing order", () => {
  assert.equal(SUITE_BARS, 216);
  const all = allBars();
  assert.equal(all.length, 216);
  assert.deepEqual([all[0].piece, all[0].bar], ["prelude", 1]);
  assert.deepEqual([all[42].piece, all[42].bar], ["allemande", 1]);
  assert.deepEqual([all[215].piece, all[215].bar], ["gigue", 36]);
});

test("next bar, today, and the run through yesterday until today is done", () => {
  const rows = [R("prelude", 1, "2027-01-01"), R("prelude", 2, "2027-01-02"), R("prelude", 3, "2027-01-03")];
  const open = bachStats(rows, "2027-01-04");
  assert.equal(open.learned, 3);
  assert.equal(open.next?.bar, 4);
  assert.equal(open.doneToday, false);
  assert.equal(open.current, 3);
  assert.equal(open.finishOn, "2027-08-04"); // 213 bars left, the first one today
  const done = bachStats([...rows, R("prelude", 4, "2027-01-04")], "2027-01-04");
  assert.equal(done.current, 4);
  assert.equal(done.today[0].bar, 4);
  assert.equal(done.finishOn, "2027-08-04"); // 212 left, starting tomorrow
});

test("a missed day restarts the run, never the bars", () => {
  const s = bachStats([R("prelude", 1, "2027-01-01"), R("prelude", 2, "2027-01-02"), R("prelude", 3, "2027-01-04")], "2027-01-05");
  assert.equal(s.learned, 3);
  assert.equal(s.current, 1);
  assert.equal(s.longest, 2);
});

test("bars he already knows count toward the suite, not the run", () => {
  const known = knownUpTo("prelude", 22).map((b) => R(b.piece, b.bar, "2027-01-01", true));
  assert.equal(known.length, 22);
  const s = bachStats([...known, R("prelude", 23, "2027-01-01")], "2027-01-01");
  assert.equal(s.learned, 23);
  assert.equal(s.next?.bar, 24);
  assert.equal(s.current, 1);
  assert.equal(s.perMovement[0].learned, 23);
  assert.equal(knownUpTo("allemande", 2).length, 44);
});
