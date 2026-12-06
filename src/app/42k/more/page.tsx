import { headers } from "next/headers";
import { CalendarSetup } from "@/components/CalendarSetup";
import { PushToggle } from "@/components/PushToggle";
import { BackgroundPicker, SettingsForm, SignOutButton } from "@/components/forms";
import { gcalScript, SCRIPT_VERSION } from "@/lib/gcalScript";
import Link from "next/link";
import { Card, CardTitle, PageTitle } from "@/components/ui";
import { getApp } from "@/lib/load";

export default async function MorePage() {
  const { data, game } = await getApp();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const key = data.settings.calendar_key ?? (data.demo ? "demo" : null);
  const script = key ? gcalScript(`${proto}://${host}`, key) : null;
  const synced = data.settings.calendar_synced_at
    ? new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Amman", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(data.settings.calendar_synced_at))
    : null;
  return (
    <>
      <PageTitle title="more" sub="settings · nudges · calendar · background · install" />
      <Link href="/" className="-mt-2 inline-block font-mono text-xs text-mute hover:text-white">← all rooms</Link>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardTitle>settings</CardTitle>
            <SettingsForm settings={data.settings} />
          </Card>
          <Card>
            <CardTitle>google calendar</CardTitle>
            <CalendarSetup settings={data.settings} script={script} synced={synced} latest={SCRIPT_VERSION} />
          </Card>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:hidden">
            <Link href="/42k/prep" className="lit col-span-2 block rounded-2xl border border-white/[0.06] bg-panel/80 p-5">
              <div className="label">menu · shop list · cooking</div>
              <div className="display mt-2 text-4xl">meal prep<span className="text-mute">.</span></div>
            </Link>
            <Link href="/42k/vision" className="lit block rounded-2xl border border-white/[0.06] bg-panel/80 p-5">
              <div className="label">board</div>
              <div className="display mt-2 text-4xl">vision<span className="text-mute">.</span></div>
            </Link>
            <Link href="/42k/poster" className="lit block rounded-2xl border border-white/[0.06] bg-panel/80 p-5">
              <div className="label">week · lock screen</div>
              <div className="display mt-2 text-4xl">posters<span className="text-mute">.</span></div>
            </Link>
          </div>

          <Card>
            <CardTitle>nudges</CardTitle>
            <PushToggle />
          </Card>

          <Card>
            <CardTitle>background</CardTitle>
            <BackgroundPicker scenes={game.scenes} />
            <p className="mt-3 text-xs text-mute">Scenes unlock as you go. The fog thins as today&apos;s score goes up. Saved on this device.</p>
          </Card>

          <Card>
            <CardTitle>install</CardTitle>
            <p className="text-sm text-mute">
              Android: Chrome ⋮ → <b className="text-white">Add to Home screen</b> → Install. Desktop: the install icon in Chrome&apos;s address bar.
            </p>
          </Card>

          {!data.demo && (
            <div className="space-y-2">
              <p className="text-center font-mono text-[11px] text-mute">signed in as {data.email}</p>
              <SignOutButton />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
