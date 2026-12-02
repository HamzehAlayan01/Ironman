import { NextResponse } from "next/server";
import { SCRIPT_VERSION } from "@/lib/gcalScript";
import { adminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/server";
import { cleanKeywords, DEFAULT_KEYWORDS, KEYWORD_ORDER } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * The Apps Script asks for his title words first, then tags events inside Google
 * (so titles never leave it). Editing the words in More needs no re-paste.
 */
export async function POST(req: Request) {
  let body: { key?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Expected JSON" }, { status: 400 });
  }
  if (!supabaseConfigured()) {
    return NextResponse.json({ keywords: DEFAULT_KEYWORDS, order: KEYWORD_ORDER, latestScript: SCRIPT_VERSION });
  }
  const key = typeof body.key === "string" ? body.key : "";
  if (!/^[a-f0-9]{48}$/.test(key)) return NextResponse.json({ error: "Bad key" }, { status: 401 });
  const { data, error } = await adminClient().from("settings").select("calendar_keywords").eq("calendar_key", key).maybeSingle();
  if (error) return NextResponse.json({ error: `${error.message}. Did you re-run supabase/schema.sql?` }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Unknown key — copy the script again from More → Google calendar" }, { status: 401 });
  return NextResponse.json({ keywords: cleanKeywords(data.calendar_keywords), order: KEYWORD_ORDER, latestScript: SCRIPT_VERSION });
}
