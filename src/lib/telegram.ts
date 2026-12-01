import "server-only";
import { addDays, fmtDay, todayISO, type ISODate } from "./dates";
import { normLog, normSettings } from "./data";
import { computeGame, HABITS, type Game } from "./game";
import { KEY, planFor } from "./plan";
import { adminClient } from "./supabase/admin";

export async function sendTelegram(chatId: string, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN not set");
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`Telegram ${res.status}: ${await res.text()}`);
}

export function cronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && req.headers.get("authorization") === `Bearer ${secret}`;
}

/** Every user who saved a Telegram chat id, with their game computed. */
export async function usersWithTelegram(): Promise<{ chatId: string; game: Game; today: ISODate }[]> {
  const db = adminClient();
  const { data: settings, error } = await db.from("settings").select("*").not("telegram_chat_id", "is", null);
  if (error) throw error;
  const today = todayISO();
  const out = [];
  for (const s of settings ?? []) {
    const [logs, strength, checkins, claims] = await Promise.all([
      db.from("daily_logs").select("*").eq("user_id", s.user_id).order("date"),
      db.from("strength_logs").select("id,date,lift,kg,reps").eq("user_id", s.user_id),
      db.from("checkins").select("date,waist_cm,body_fat,notes").eq("user_id", s.user_id),
      db.from("reward_claims").select("reward_id,claimed_at").eq("user_id", s.user_id),
    ]);
    const game = computeGame({
      today,
      logs: (logs.data ?? []).map(normLog),
      settings: normSettings(s),
      strength: (strength.data ?? []).map((r) => ({ id: String(r.id), date: String(r.date), lift: r.lift, kg: Number(r.kg), reps: Number(r.reps) })),
      checkins: (checkins.data ?? []).map((r) => ({
        date: String(r.date),
        waist_cm: r.waist_cm == null ? null : Number(r.waist_cm),
        body_fat: r.body_fat == null ? null : Number(r.body_fat),
        notes: r.notes,
      })),
      claims: claims.data ?? [],
    });
    out.push({ chatId: String(s.telegram_chat_id), game, today });
  }
  return out;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function dailyMessage(game: Game, today: ISODate): string | null {
  if (today < KEY.start || today > KEY.planEnd) return null;
  const r = game.results[today];
  const tomorrow = planFor(addDays(today, 1));
  const lines: string[] = [];
  if (!r || !r.logged) {
    lines.push(`⏰ <b>Nothing logged today yet.</b> Streak 🔥${game.streak} is on the line.`);
  } else if (r.score < 7) {
    const missing = HABITS.filter((h) => !r.habits[h.key]).map((h) => h.label);
    lines.push(`📊 <b>${r.score}/7 today</b> (+${r.points} XP). Still open:`);
    lines.push(missing.join(" · "));
    if (!r.green) lines.push(r.habits.diet ? "Not green yet (5 of 7 with diet). Two misses in a row cost the jar." : "Diet decides the day — it isn't in yet.");
  } else {
    return null; // perfect day — no nagging
  }
  lines.push("");
  lines.push(`<b>Tomorrow</b> · ${esc(fmtDay(tomorrow.date))}`);
  if (tomorrow.lift !== "—") lines.push(`🏋️ ${esc(tomorrow.lift)}`);
  if (tomorrow.km) lines.push(`🏃 ${esc(tomorrow.run)} · ${tomorrow.km} km`);
  lines.push(`🍽️ ${esc(tomorrow.dayType)} · ${tomorrow.macros.kcal} kcal · ${tomorrow.macros.protein} g protein`);
  return lines.join("\n");
}

export function weeklyMessage(game: Game, today: ISODate): string | null {
  // runs Saturday morning: report the week that ended yesterday (Fri)
  const last = game.weeks.find((w) => w.end === addDays(today, -1));
  if (!last) return null;
  const prev = game.weeks.find((w) => w.week === last.week - 1);
  const next = game.weeks.find((w) => w.week === last.week + 1);
  const change = last.avgWeight != null && prev?.avgWeight != null ? Math.round((last.avgWeight - prev.avgWeight) * 10) / 10 : null;
  const target = game.series.find((s) => s.date === last.end)?.target;
  const charges = game.jar.charges.filter((c) => c.date >= last.start && c.date <= last.end);
  const lines = [
    `🏁 <b>${last.label} report</b> · ${esc(fmtDay(last.start))} – ${esc(fmtDay(last.end))}`,
    "",
    `⚖️ Avg ${last.avgWeight ?? "—"} kg${change != null ? ` (${change > 0 ? "+" : ""}${change})` : ""} · target ${target ?? "—"}`,
    `🏃 ${last.actualKm} / ${last.plannedKm} km`,
    `🏋️ ${last.liftsDone} / ${last.liftsPlanned} lifts`,
    `🟩 ${last.greenDays}/7 green days · +${last.points.toLocaleString()} XP`,
    `🍱 Meal prep ${last.mealPrep ? "✅" : "❌"}`,
    charges.length ? `🫙 Jar +${charges.reduce((a, c) => a + c.amount, 0)} JD (${charges.map((c) => esc(c.reason)).join(", ")})` : "🫙 Jar untouched 💪",
    "",
    `Level ${game.level.level} · ${esc(game.level.name)} · ${game.totalPoints.toLocaleString()} XP · 🔥${game.streak}`,
  ];
  if (next) {
    const long = planFor(next.end);
    lines.push("", `<b>This week (${next.label})</b>: ${next.plannedKm} km · long run ${long.km ?? "—"} km on ${esc(fmtDay(long.date))}`);
  }
  return lines.join("\n");
}
