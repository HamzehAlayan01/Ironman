import { NextResponse } from "next/server";
import { cronAuthorized, sendTelegram, usersWithTelegram, weeklyMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

// Saturday 04:00 UTC = 7 AM in Amman (see vercel.json)
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const users = await usersWithTelegram();
  let sent = 0;
  for (const u of users) {
    const msg = weeklyMessage(u.game, u.today);
    if (msg) {
      await sendTelegram(u.chatId, msg);
      sent++;
    }
  }
  return NextResponse.json({ ok: true, users: users.length, sent });
}
