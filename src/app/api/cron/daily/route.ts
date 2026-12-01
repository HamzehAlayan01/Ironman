import { NextResponse } from "next/server";
import { cronAuthorized, dailyMessage, sendTelegram, usersWithTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

// 18:00 UTC = 9 PM in Amman (see vercel.json)
export async function GET(req: Request) {
  if (!cronAuthorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const users = await usersWithTelegram();
  let sent = 0;
  for (const u of users) {
    const msg = dailyMessage(u.game, u.today);
    if (msg) {
      await sendTelegram(u.chatId, msg);
      sent++;
    }
  }
  return NextResponse.json({ ok: true, users: users.length, sent });
}
