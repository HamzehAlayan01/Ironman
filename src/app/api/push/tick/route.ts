import { NextResponse } from "next/server";
import { addDays, dateRange, todayISO, TZ } from "@/lib/dates";
import { normLog, normSettings } from "@/lib/data";
import { HABITS, isLogged, scoreDay } from "@/lib/game";
import { nudgesFor } from "@/lib/nudges";
import { KEY, planWith, weekOf, weekStart } from "@/lib/plan";
import { pushConfigured, sendPush, type PushSub } from "@/lib/push";
import { adminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * Called every 15 minutes by Supabase pg_cron (see supabase/push-cron.sql) with the PUSH_SECRET.
 * Works out which nudges are due for each subscribed user, sends each kind at most once a day.
 */
async function tick(req: Request) {
  const secret = process.env.PUSH_SECRET?.trim();
  const given = req.headers.get("x-push-secret") ?? new URL(req.url).searchParams.get("key") ?? "";
  if (!secret || given !== secret) return NextResponse.json({ error: "Bad key" }, { status: 401 });
  if (!pushConfigured()) return NextResponse.json({ error: "VAPID keys missing" }, { status: 500 });

  const db = adminClient();
  const origin = new URL(req.url).origin;
  const today = todayISO();
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
  const minutes = Number(parts.find((p) => p.type === "hour")?.value ?? 0) * 60 + Number(parts.find((p) => p.type === "minute")?.value ?? 0);

  const { data: subs, error } = await db.from("push_subscriptions").select("user_id,endpoint,p256dh,auth");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const users = [...new Set((subs ?? []).map((s) => s.user_id as string))];
  const report: Record<string, string[]> = {};

  for (const uid of users) {
    const sat = weekStart(weekOf(today)); // this Sat→Fri week
    const [{ data: s }, { data: logs }] = await Promise.all([
      db.from("settings").select("*").eq("user_id", uid).maybeSingle(),
      db.from("daily_logs").select("*").eq("user_id", uid).gte("date", sat).lte("date", today),
    ]);
    const settings = normSettings(s);
    const byDate = new Map((logs ?? []).map((r) => [r.date as string, normLog(r)]));
    const log = byDate.get(today);
    const plan = planWith(today, settings.reviews);
    const r = scoreDay(log, plan);
    const weekPrepped = dateRange(sat, today).some((d) => !!byDate.get(d)?.meal_prep);
    const due = nudgesFor({
          minutes,
          today: plan,
          tomorrow: planWith(addDays(today, 1), settings.reviews),
          logged: isLogged(log),
          score: r.score,
          green: r.green,
          missing: HABITS.filter((h) => !r.habits[h.key]).map((h) => h.label.toLowerCase()),
          ranToday: (log?.run_km ?? 0) > 0,
          weekPrepped,
          reviewWaiting: plan.dayName === "Sat" && today >= "2026-12-12" && !settings.reviews.some((x) => x.date === today),
          raceDone: today > KEY.race,
        });
    report[uid] = [];
    for (const n of due) {
      const { error: dup } = await db.from("push_sent").insert({ user_id: uid, date: today, kind: n.kind });
      if (dup) continue; // already sent today (unique user_id, date, kind)
      for (const sub of (subs ?? []).filter((x) => x.user_id === uid) as (PushSub & { user_id: string })[]) {
        const res = await sendPush(sub, { ...n, tag: n.kind }, origin);
        if (res === "gone") await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
        report[uid].push(`${n.kind}:${res}`);
      }
    }
  }
  return NextResponse.json({ ok: true, today, minutes, sent: report });
}

export const GET = tick;
export const POST = tick;
