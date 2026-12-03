import { test } from "node:test";
import assert from "node:assert/strict";
import { audiobookProgress, planBooks, planEpisodes, type SpEpisode } from "../src/lib/spotifyPlan.ts";

const sp = (id: string, extra: Partial<SpEpisode> = {}): SpEpisode => ({ spotify_id: id, title: id, show: "S", cover: null, url: null, minutes: 60, position: 0, listened: 0, fully_played: false, ...extra });
const ex = (id: string, spotify_id: string | null, extra: Record<string, unknown> = {}) => ({ id, spotify_id, status: "queue" as const, current: 0, started: null, today_on: null, today_min: 0, ...extra });

test("playlist = the queue: new ones added, removed ones leave, finished ones stay in history", () => {
  const p = planEpisodes(
    [ex("a", "s1"), ex("b", "s2"), ex("c", "s3", { status: "done" }), ex("m", null)],
    [sp("s1", { position: 1 }), sp("s4", { position: 0 })],
    "2026-12-05",
  );
  assert.deepEqual(p.insert.map((x) => x.spotify_id), ["s4"]);
  assert.deepEqual(p.update.map((x) => x.id), ["a"]);
  assert.deepEqual(p.remove, ["b"]); // s2 left the playlist; s3 was listened (kept); m was added by hand (kept)
});

test("Spotify's play position moves progress forward only, and counts as today's minutes", () => {
  const p = planEpisodes([ex("a", "s1", { current: 10, started: "2026-12-03", today_on: "2026-12-05", today_min: 5 })], [sp("s1", { listened: 25 })], "2026-12-05");
  assert.equal(p.update[0].patch.current, 25);
  assert.equal(p.update[0].patch.today_min, 20);
  const back = planEpisodes([ex("a", "s1", { current: 30 })], [sp("s1", { listened: 25 })], "2026-12-05");
  assert.equal(back.update[0].patch.current, undefined);
  const done = planEpisodes([ex("a", "s1", { current: 30 })], [sp("s1", { fully_played: true })], "2026-12-05");
  assert.equal(done.update[0].patch.status, "done");
});

test("audiobooks: progress from chapters, logged as reading sessions; untouched ones leave with the playlist", () => {
  assert.deepEqual(audiobookProgress([{ duration_ms: 1_800_000, resume_point: { fully_played: true } }, { duration_ms: 1_800_000, resume_point: { resume_position_ms: 600_000 } }]), { minutes: 60, listened: 40 });
  const p = planBooks(
    [
      { id: "x", spotify_id: "b1", status: "queue", current: 0, started: null },
      { id: "y", spotify_id: "b2", status: "queue", current: 0, started: null },
      { id: "z", spotify_id: "b3", status: "reading", current: 50, started: "2026-12-01" },
    ],
    [{ spotify_id: "b1", title: "B1", author: null, cover: null, minutes: 420, listened: 30 }, { spotify_id: "b4", title: "New", author: "A", cover: null, minutes: 300, listened: 0 }],
    "2026-12-05",
  );
  assert.deepEqual(p.sessions, [{ book_id: "x", pages: 30, minutes: 30 }]);
  assert.equal(p.update[0].patch.status, "reading");
  assert.equal(p.insert[0].status, "queue");
  assert.deepEqual(p.remove, ["y"]); // b3 is started, so it stays even though it left the playlist
});
