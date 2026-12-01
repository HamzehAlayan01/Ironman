import "server-only";
import { cache } from "react";
import { loadData } from "./data";
import { computeGame } from "./game";

/** One database round-trip + one scoring pass per request, shared by layout and page. */
export const getApp = cache(async () => {
  const data = await loadData();
  const game = computeGame({
    today: data.today,
    logs: data.logs,
    settings: data.settings,
    strength: data.strength,
    checkins: data.checkins,
    claims: data.claims,
  });
  return { data, game };
});
