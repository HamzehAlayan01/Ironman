import { NextResponse } from "next/server";
import { doneFrom, prefsFrom, toRows } from "@/lib/calendar";
import { addDays } from "@/lib/dates";
import { normLog, normSettings } from "@/lib/data";
import { SCRIPT_VERSION } from "@/lib/gcalScript";
import { schedule, type Busy } from "@/lib/schedule";
import { adminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Called by the Apps Script in Hamzeh's Google account (Saturday trigger, or the "re-plan" button):
 * { key, now, busy: [{ start, end }] } → where to put this week's sessions. Only times are sent, never titles.
 */
export async function POST(req: Request) {
  let body: { key?: unknown; now?: unknown; busy?: unknown; version?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON" }, { status: 400 });
  }
  const key = typeof body.key === "string" ? body.key : "";
  const busy: Busy[] = (Array.isArray(body.busy) ? body.busy : [])
    .slice(0, 2000)
    .filter((b): b is Busy => !!b && typeof b.start === "string" && typeof b.end === "string");
  let now = typeof body.now === "string" && !Number.isNaN(Date.parse(body.now)) ? body.now : new Date().toISOString();
  if (Math.abs(Date.parse(now) - Date.now()) > 36 * 3600 * 1000) now = new Date().toISOString();

  // demo mode: no database, any key works — handy for trying the script against `npm run dev`
  if (!supabaseConfigured()) {
    const r = schedule({ now, busy, prefs: prefsFrom(DEFAULT_SETTINGS) });
    return NextResponse.json({ ...r, until: `${r.until}T23:59:59+03:00` });
  }

  if (!/^[a-f0-9]{48}$/.test(key)) return NextResponse.json({ error: "Bad key" }, { status: 401 });
  const db = adminClient();
  const { data: row, error } = await db.from("settings").select("*").eq("calendar_key", key).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!row) return NextResponse.json({ error: "Unknown key — copy the script again from More → Calendar" }, { status: 401 });

  const userId = String(row.user_id);
  const settings = normSettings(row);
  const today = now.slice(0, 10);
  const { data: logs } = await db
    .from("daily_logs")
    .select("*")
    .eq("user_id", userId)
    .gte("date", addDays(today, -1))
    .lte("date", addDays(today, 9));

  const r = schedule({ now, busy, prefs: prefsFrom(settings), done: doneFrom((logs ?? []).map(normLog)) });

  // keep what already happened today, replace everything from now on
  await db.from("schedule").delete().eq("user_id", userId).gte("date", r.from).lte("date", r.until).gte("starts_at", now);
  if (r.sessions.length || r.yours.length) {
    const { error: e2 } = await db.from("schedule").upsert(toRows(userId, r), { onConflict: "user_id,date,kind" });
    if (e2) return NextResponse.json({ error: `${e2.message}. Did you re-run supabase/schema.sql?` }, { status: 500 });
  }
  await db
    .from("settings")
    .update({
      calendar_synced_at: new Date().toISOString(),
      calendar_warnings: r.warnings.join("\n") || null,
      calendar_script_version: Number.isInteger(body.version) ? Number(body.version) : null,
    })
    .eq("user_id", userId);

  return NextResponse.json({ ...r, until: `${r.until}T23:59:59+03:00`, latestScript: SCRIPT_VERSION });
}
