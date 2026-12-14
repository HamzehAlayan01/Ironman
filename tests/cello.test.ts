import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_LECTURES, cardPool, courseFor, heardFromChapters, lecture, nextUp, PATH, quizFor, review, session, unlocked } from "../src/lib/cello/path.ts";
import { PIECES, CELLO_THREAD } from "../src/lib/cello/pieces.ts";
import { COMPOSERS, FORMS, STORIES, TERMS } from "../src/lib/cello/world.ts";
import { earQuestion } from "../src/lib/cello/ear.ts";

test("the path covers all 120 lectures exactly once", () => {
  assert.equal(ALL_LECTURES.length, 120);
  assert.equal(PATH.length, 120);
  assert.equal(new Set(PATH).size, 120);
  for (const id of PATH) assert.ok(lecture(id), id);
  const counts = { fund: 16, listen: 48, orch: 32, piano: 24 } as Record<string, number>;
  for (const [c, n] of Object.entries(counts)) assert.equal(ALL_LECTURES.filter((l) => l.course === c).length, n, c);
});

test("every reference points at something real; every quiz is well-formed", () => {
  const pieces = new Set(PIECES.map((p) => p.id));
  assert.equal(pieces.size, PIECES.length, "duplicate piece ids");
  const terms = new Set(TERMS.map((t) => t.id));
  const comps = new Set(COMPOSERS.map((c) => c.id));
  const stories = new Set(STORIES.map((s) => s.id));
  for (const l of ALL_LECTURES) {
    l.listen.forEach((p) => assert.ok(pieces.has(p), `${l.id} listens to unknown ${p}`));
    l.terms?.forEach((t) => assert.ok(terms.has(t), `${l.id} term ${t}`));
    l.composers?.forEach((c) => assert.ok(comps.has(c), `${l.id} composer ${c}`));
    l.stories?.forEach((s) => assert.ok(stories.has(s), `${l.id} story ${s}`));
    assert.ok(l.cards.length >= 4, `${l.id} cards`);
    for (const q of l.quiz) assert.ok(q.o.length === 4 || q.o.length === 3, `${l.id}: ${q.q}`), assert.ok(q.a >= 0 && q.a < q.o.length);
  }
  STORIES.forEach((s) => s.composer && assert.ok(comps.has(s.composer), s.id));
  COMPOSERS.forEach((c) => c.influences?.forEach((i) => assert.ok(comps.has(i), `${c.id} ← ${i}`)));
  FORMS.forEach((f) => f.pieces.forEach((p) => assert.ok(pieces.has(p), `${f.id} ${p}`)));
  Object.values(CELLO_THREAD).flat().forEach((p) => assert.ok(pieces.has(p), p));
});

test("quiz shuffles keep the right answer", () => {
  for (const l of ALL_LECTURES) {
    const qs = quizFor(l);
    qs.forEach((q, i) => {
      if (i < l.quiz.length) assert.equal(q.o[q.a], l.quiz[i].o[l.quiz[i].a], `${l.id} q${i}`);
    });
  }
});

test("hearing lectures unlocks their cards, terms, composers and stories; next up follows the path", () => {
  const heard = new Set(["fund-01", "fund-02"]);
  const u = unlocked(heard);
  assert.ok(u.terms.has("timbre") && u.composers.has("stravinsky"));
  const pool = cardPool(heard, [{ id: "x", lecture_id: "fund-01", front: "my q", back: "my a" }]);
  assert.ok(pool.some((c) => c.id === "fund-01:0") && pool.some((c) => c.id === "m:x") && pool.some((c) => c.id === "t:timbre"));
  assert.equal(nextUp(heard)?.id, "fund-03");
});

test("spaced repetition: good grows the gap, again resets it, new cards are capped", () => {
  let s = review(null, 2, "2027-01-01", "a");
  assert.equal(s.ivl, 1);
  s = review(s, 2, "2027-01-02", "a");
  assert.equal(s.ivl, 3);
  s = review(s, 2, "2027-01-05", "a");
  assert.ok(s.ivl >= 7);
  s = review(s, 0, "2027-01-12", "a");
  assert.equal(s.ivl, 1);
  assert.equal(s.lapses, 1);
  const pool = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, front: "", back: "", kind: "lecture" as const }));
  assert.equal(session(pool, new Map(), "2027-01-01", 10).fresh.length, 5);
});

test("Spotify chapters map to lectures by title, by number, or by order", () => {
  assert.equal(courseFor("How to Listen to and Understand Great Music, 3rd Edition"), "listen");
  assert.equal(courseFor("The 30 Greatest Orchestral Works"), "orch");
  assert.equal(courseFor("Understanding the Fundamentals of Music"), "fund");
  assert.equal(courseFor("Some Other Book"), null);
  const done = { fully_played: true };
  assert.deepEqual(
    heardFromChapters("listen", [
      { name: "Lecture 23: Classical-Era Form—Sonata Form, Part 1", duration_ms: 1, resume_point: done },
      { name: "Lecture Ten - Fugue", duration_ms: 1, resume_point: done },
      { name: "Lecture 11", duration_ms: 100, resume_point: { resume_position_ms: 95 } },
      { name: "Lecture 12", duration_ms: 100, resume_point: { resume_position_ms: 20 } },
    ]).sort(),
    ["listen-10", "listen-11", "listen-23"],
  );
  const chapters = Array.from({ length: 16 }, (_, i) => ({ name: `Chapter ${i + 1}`, duration_ms: 1, resume_point: i < 2 ? done : null }));
  assert.deepEqual(heardFromChapters("fund", chapters), ["fund-01", "fund-02"]);
});

test("ear questions always contain their answer", () => {
  for (const d of ["interval", "chord", "cadence", "mode"] as const)
    for (const lv of [1, 2, 3] as const)
      for (let s = 1; s < 40; s++) {
        const q = earQuestion(d, lv, s);
        assert.ok(q.options.includes(q.answer), `${d} ${lv}`);
        assert.ok(q.steps.length > 0);
      }
});
