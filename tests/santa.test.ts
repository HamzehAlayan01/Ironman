import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanWishlist, draw, SANTA_NAMES, slugOf, validPin, validToken } from "../src/lib/santa.ts";

test("the draw is one loop: nobody gets themselves, everyone gives and gets once, no pairs swap", () => {
  for (let seed = 1; seed < 400; seed++) {
    let x = seed;
    const rnd = () => ((x = (x * 16807) % 2147483647) / 2147483647);
    const d = draw(SANTA_NAMES, rnd);
    const givers = Object.keys(d);
    assert.equal(givers.length, SANTA_NAMES.length);
    assert.equal(new Set(Object.values(d)).size, SANTA_NAMES.length);
    for (const g of givers) assert.notEqual(d[g], g);
    // follow the loop from the first name: it must visit all 13 before coming back
    let at = SANTA_NAMES[0];
    for (let k = 1; k < SANTA_NAMES.length; k++) {
      at = d[at];
      assert.notEqual(at, SANTA_NAMES[0]);
    }
    assert.equal(d[at], SANTA_NAMES[0]);
  }
});

test("slugs are unique and url-safe", () => {
  const s = SANTA_NAMES.map(slugOf);
  assert.equal(new Set(s).size, s.length);
  assert.equal(slugOf("Abu Sitteh"), "abu-sitteh");
});

test("wishlists, pins and session keys are cleaned", () => {
  assert.deepEqual(cleanWishlist(["  a  book ", "", null, "socks"]), ["a book", "socks"]);
  assert.equal(cleanWishlist(Array(30).fill("x")).length, 12);
  assert.deepEqual(cleanWishlist("nope"), []);
  assert.ok(validPin("0420"));
  assert.ok(!validPin("42"));
  assert.ok(!validPin(1234));
  assert.ok(validToken("A".repeat(43)));
  assert.ok(!validToken("A".repeat(42)));
  assert.ok(!validToken("A".repeat(42) + "'"));
  assert.ok(!validToken(null));
});
