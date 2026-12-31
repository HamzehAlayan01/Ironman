"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addDays, isISODate } from "@/lib/dates";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";
import { BOOL_FIELDS, cleanKeywords, LIFTS, NUMBER_FIELDS, type DayPatch, type Settings } from "@/lib/types";

type Result = { ok: true } | { ok: false; error: string };

async function userClient() {
  if (!supabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) throw new Error("Not signed in");
  return { supabase, user: { id } };
}

const DEMO: Result = { ok: false, error: "Demo mode — connect Supabase to save." };

function cleanNumber(v: unknown, min: number, max: number): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`Value out of range: ${v}`);
  return n;
}

const LIMITS: Record<(typeof NUMBER_FIELDS)[number], [number, number]> = {
  weight: [30, 250],
  steps: [0, 100000],
  protein: [0, 600],
  kcal: [0, 10000],
  net_carbs: [0, 1500],
  sleep_h: [0, 24],
  run_km: [0, 200],
  run_seconds: [0, 86400],
  energy: [1, 5],
};

export async function saveDay(date: string, patch: DayPatch): Promise<Result> {
  if (!isISODate(date)) return { ok: false, error: "Bad date" };
  const row: Record<string, unknown> = {};
  try {
    for (const k of NUMBER_FIELDS) if (k in patch) row[k] = cleanNumber(patch[k], ...LIMITS[k]);
    for (const k of BOOL_FIELDS) if (k in patch) row[k] = patch[k] == null ? null : !!patch[k];
    if ("notes" in patch) row.notes = patch.notes ? String(patch.notes).slice(0, 2000) : null;
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const c = await userClient();
  if (!c) return DEMO;
  const { error } = await c.supabase
    .from("daily_logs")
    .upsert({ user_id: c.user.id, date, ...row, updated_at: new Date().toISOString() }, { onConflict: "user_id,date" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addStrength(form: FormData): Promise<Result> {
  const date = String(form.get("date"));
  const lift = String(form.get("lift"));
  if (!isISODate(date) || !(LIFTS as readonly string[]).includes(lift)) return { ok: false, error: "Bad input" };
  let kg: number | null, reps: number | null;
  try {
    kg = cleanNumber(form.get("kg") || 0, 0, 500);
    reps = cleanNumber(form.get("reps"), 1, 100);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (reps == null) return { ok: false, error: "Reps needed" };
  const c = await userClient();
  if (!c) return DEMO;
  const { error } = await c.supabase.from("strength_logs").insert({ user_id: c.user.id, date, lift, kg: kg ?? 0, reps });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteStrength(id: string): Promise<Result> {
  const c = await userClient();
  if (!c) return DEMO;
  const { error } = await c.supabase.from("strength_logs").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveCheckin(form: FormData): Promise<Result> {
  const date = String(form.get("date"));
  if (!isISODate(date)) return { ok: false, error: "Bad date" };
  let waist: number | null, bf: number | null;
  try {
    waist = cleanNumber(form.get("waist_cm"), 40, 200);
    bf = cleanNumber(form.get("body_fat"), 2, 60);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const notes = String(form.get("notes") ?? "").slice(0, 1000) || null;
  const c = await userClient();
  if (!c) return DEMO;
  const { error } = await c.supabase
    .from("checkins")
    .upsert({ user_id: c.user.id, date, waist_cm: waist, body_fat: bf, notes }, { onConflict: "user_id,date" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Result> {
  const row: Record<string, unknown> = {};
  try {
    if ("start_weight" in patch) row.start_weight = cleanNumber(patch.start_weight, 30, 250);
    if ("goal_weight" in patch) row.goal_weight = cleanNumber(patch.goal_weight, 30, 250);
    if ("goal_pace_s" in patch) row.goal_pace_s = cleanNumber(patch.goal_pace_s, 180, 900);
    if ("jar_long_run" in patch) row.jar_long_run = cleanNumber(patch.jar_long_run, 0, 1000);
    if ("jar_meal_prep" in patch) row.jar_meal_prep = cleanNumber(patch.jar_meal_prep, 0, 1000);
    if ("jar_double_miss" in patch) row.jar_double_miss = cleanNumber(patch.jar_double_miss, 0, 1000);
    if ("jar_paid" in patch) row.jar_paid = cleanNumber(patch.jar_paid, 0, 100000);
    if ("jar_mode" in patch) row.jar_mode = patch.jar_mode === "jd" ? "jd" : "xp";
    if ("letter_written" in patch) row.letter_written = !!patch.letter_written;
    for (const k of ["why_text", "identity", "bundle"] as const) {
      if (k in patch) row[k] = String(patch[k] ?? "").trim().slice(0, 300) || null;
    }
    if ("work_start" in patch) {
      const t = String(patch.work_start ?? "").trim();
      const m = /^(\d{1,2}):(\d{2})$/.exec(t);
      if (!m || Number(m[1]) > 12 || Number(m[2]) > 59) throw new Error("Work start should look like 09:00");
      row.work_start = `${m[1].padStart(2, "0")}:${m[2]}`;
    }
    if ("commute_min" in patch) row.commute_min = cleanNumber(patch.commute_min, 0, 180);
    if ("calendar_keywords" in patch) row.calendar_keywords = cleanKeywords(patch.calendar_keywords);
    if ("calendar_script_url" in patch) {
      const u = String(patch.calendar_script_url ?? "").trim();
      if (u && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u))
        throw new Error("Paste the web app URL from Apps Script — it ends in /exec");
      row.calendar_script_url = u || null;
    }
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const nullable = ["why_text", "identity", "bundle", "calendar_script_url"];
  for (const k of Object.keys(row)) if (row[k] == null && !nullable.includes(k)) delete row[k];
  const c = await userClient();
  if (!c) return DEMO;
  const { error } = await c.supabase.from("settings").upsert({ user_id: c.user.id, ...row }, { onConflict: "user_id" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function claimReward(id: string): Promise<Result> {
  if (!/^[a-z0-9_-]{1,40}$/.test(id)) return { ok: false, error: "Bad reward" };
  const c = await userClient();
  if (!c) return DEMO;
  const { error } = await c.supabase.from("reward_claims").upsert({ user_id: c.user.id, reward_id: id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

function authError(message: string): string {
  if (/JSON|fetch failed|ENOTFOUND/i.test(message)) {
    return "Couldn't reach Supabase. Check NEXT_PUBLIC_SUPABASE_URL on Vercel is exactly https://<project-ref>.supabase.co, then redeploy.";
  }
  if (/invalid api key/i.test(message)) return "Supabase rejected the key — check NEXT_PUBLIC_SUPABASE_ANON_KEY on Vercel, then redeploy.";
  return message;
}

export async function signIn(_: unknown, form: FormData): Promise<{ error?: string; message?: string }> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!supabaseConfigured()) return { error: "Supabase isn't configured yet (see README)." };
  // sign-in only: the site is private (15 Dec). No sign-up from the app; sign-ups are
  // also switched off in Supabase (Authentication → Sign In / Providers).
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authError(error.message) };
  redirect("/");
}

export async function signOut() {
  if (supabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

const PHOTO_KINDS = ["checkin", "vision"] as const;

/** Called after the browser uploaded the file to Storage: records it. */
export async function addPhoto(p: {
  kind: string;
  date: string;
  path: string;
  pose?: string | null;
  board?: string | null;
  caption?: string | null;
}): Promise<Result> {
  if (!(PHOTO_KINDS as readonly string[]).includes(p.kind) || !isISODate(p.date)) return { ok: false, error: "Bad photo" };
  const c = await userClient();
  if (!c) return DEMO;
  if (!p.path.startsWith(`${c.user.id}/`) || p.path.includes("..")) return { ok: false, error: "Bad path" };
  const clean = (v: string | null | undefined, n: number) => (v ? String(v).trim().slice(0, n) || null : null);
  const { error } = await c.supabase.from("photos").insert({
    user_id: c.user.id,
    kind: p.kind,
    date: p.date,
    path: p.path,
    pose: clean(p.pose, 20),
    board: clean(p.board, 30),
    caption: clean(p.caption, 140),
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deletePhoto(id: string): Promise<Result> {
  const c = await userClient();
  if (!c) return DEMO;
  const { data, error } = await c.supabase.from("photos").select("path").eq("id", id).maybeSingle();
  if (error || !data) return { ok: false, error: error?.message ?? "Not found" };
  await c.supabase.storage.from("r42k").remove([data.path]);
  const del = await c.supabase.from("photos").delete().eq("id", id);
  if (del.error) return { ok: false, error: del.error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

// ------------------------------------------------------------------ Google Calendar

/** A new shared secret for the Apps Script. The old script stops working until it's re-copied. */
export async function newCalendarKey(): Promise<Result> {
  const c = await userClient();
  if (!c) return DEMO;
  const { randomBytes } = await import("node:crypto");
  const key = randomBytes(24).toString("hex");
  const { error } = await c.supabase
    .from("settings")
    .upsert({ user_id: c.user.id, calendar_key: key }, { onConflict: "user_id" });
  if (error) return { ok: false, error: `${error.message}. Did you re-run supabase/schema.sql?` };
  revalidatePath("/42k/more");
  return { ok: true };
}

/** Asks the Apps Script (deployed as a web app) to read the calendar and place the week again. */
export async function replanWeek(): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const c = await userClient();
  if (!c) return { ok: false, error: "Demo mode — connect Supabase first." };
  const { data: s } = await c.supabase
    .from("settings")
    .select("calendar_key,calendar_script_url")
    .eq("user_id", c.user.id)
    .maybeSingle();
  if (!s?.calendar_key || !s?.calendar_script_url) return { ok: false, error: "Connect your calendar in More first." };
  try {
    const res = await fetch(String(s.calendar_script_url), {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ key: s.calendar_key }),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(55_000),
    });
    let out: { error?: string; placed?: number; warnings?: string[] };
    try {
      out = JSON.parse(await res.text());
    } catch {
      return { ok: false, error: "The script didn't answer. Is it deployed as a web app with access set to Anyone?" };
    }
    if (out.error) return { ok: false, error: out.error };
    revalidatePath("/", "layout");
    const missed = out.warnings?.length ?? 0;
    return { ok: true, text: `${out.placed ?? 0} placed${missed ? ` · ${missed} didn't fit` : ""}` };
  } catch (e) {
    return { ok: false, error: `Couldn't reach the script: ${(e as Error).message}` };
  }
}

/** Saturday check-in: yes/no to the one suggestion. The server re-derives the suggestion, so only the answer is trusted. */
export async function answerReview(date: string, answer: "yes" | "no"): Promise<Result> {
  if (!isISODate(date) || (answer !== "yes" && answer !== "no")) return { ok: false, error: "Bad answer" };
  const { getApp } = await import("@/lib/load");
  const { weeklyReview } = await import("@/lib/review");
  const { data, game } = await getApp();
  const r = weeklyReview(data.today, data.logs, (d) => game.results[d], data.settings.reviews, data.settings.goal_weight);
  if (!r || r.date !== date) return { ok: false, error: "That check-in has passed" };
  const s = r.suggestion;
  const row = {
    date,
    kind: s.kind,
    answer,
    kcal: answer === "yes" && s.kcal != null ? s.kcal : null,
    focus: answer === "yes" ? s.focus : null,
  };
  const c = await userClient();
  if (!c) return DEMO;
  const reviews = [...data.settings.reviews.filter((x) => x.date !== date), row].slice(-60);
  const { error } = await c.supabase.from("settings").upsert({ user_id: c.user.id, reviews }, { onConflict: "user_id" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}



/** Today's quote → another one (a cookie, so it's per phone and resets tomorrow). */
export async function nextQuote(date: string): Promise<Result> {
  if (!isISODate(date)) return { ok: false, error: "Bad date" };
  const { cookies } = await import("next/headers");
  const jar = await cookies();
  const [d, n] = (jar.get("r42k-qskip")?.value ?? "").split(":");
  const next = d === date ? (Number(n) || 0) + 1 : 1;
  jar.set("r42k-qskip", `${date}:${next}`, { path: "/", maxAge: 60 * 60 * 36, sameSite: "lax", httpOnly: true });
  revalidatePath("/42k", "layout");
  return { ok: true };
}

/** "the line.": log or take back a slip for today or yesterday (the only days that can be marked). */
/** "the sit.": meditation minutes for today or yesterday (0 = take it back). */
export async function setSit(date: string, minutes: number): Promise<Result> {
  const { getApp } = await import("@/lib/load");
  const { data } = await getApp();
  if (!isISODate(date) || (date !== data.today && date !== addDays(data.today, -1))) return { ok: false, error: "Only today or yesterday" };
  const m = Math.round(Number(minutes));
  if (!Number.isFinite(m) || m < 0 || m > 600) return { ok: false, error: "Minutes from 0 to 600" };
  const c = await userClient();
  if (!c) return DEMO;
  const sits: Record<string, number> = { ...data.settings.sits };
  if (m > 0) sits[date] = m;
  else delete sits[date];
  const { error } = await c.supabase.from("settings").upsert({ user_id: c.user.id, sits }, { onConflict: "user_id" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setSlip(date: string, slipped: boolean): Promise<Result> {
  const { getApp } = await import("@/lib/load");
  const { data } = await getApp();
  if (!isISODate(date) || (date !== data.today && date !== addDays(data.today, -1))) return { ok: false, error: "Only today or yesterday" };
  const c = await userClient();
  if (!c) return DEMO;
  const slips = [...new Set([...data.settings.slips.filter((d) => d !== date), ...(slipped ? [date] : [])])].sort().slice(-400);
  const { error } = await c.supabase.from("settings").upsert({ user_id: c.user.id, slips }, { onConflict: "user_id" });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}
