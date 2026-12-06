import "server-only";
import * as webpush from "web-push";

export type PushSub = { endpoint: string; p256dh: string; auth: string };

export function pushConfigured(): boolean {
  return !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

/** Send one notification. Returns "gone" when the browser dropped the subscription (delete it). */
export async function sendPush(sub: PushSub, msg: { title: string; body: string; url: string; tag?: string }, origin: string) {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || origin, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(msg), { TTL: 3 * 3600, urgency: "high" });
    return "ok" as const;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) return "gone" as const;
    return "error" as const;
  }
}
