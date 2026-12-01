import { BackgroundPicker, SettingsForm, SignOutButton } from "@/components/forms";
import Link from "next/link";
import { Card, CardTitle, PageTitle } from "@/components/ui";
import { getApp } from "@/lib/load";

export default async function MorePage() {
  const { data, game } = await getApp();
  return (
    <>
      <PageTitle title="more" sub="settings · background · install" />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardTitle>settings</CardTitle>
            <SettingsForm settings={data.settings} />
            <details className="mt-3 text-xs text-mute">
              <summary className="cursor-pointer text-white/80">How do I get Telegram reminders?</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>Open the bot you set up for this app in Telegram and press Start.</li>
                <li>Message @userinfobot — it replies with your numeric id.</li>
                <li>Paste that id above and save. You&apos;ll get a nudge at 9 PM if the day isn&apos;t 7/7, and a report every Saturday morning.</li>
              </ol>
            </details>
          </Card>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:hidden">
            <Link href="/vision" className="lit block rounded-2xl border border-white/[0.06] bg-panel/80 p-5">
              <div className="label">board</div>
              <div className="display mt-2 text-4xl">vision<span className="text-mute">.</span></div>
            </Link>
            <Link href="/poster" className="lit block rounded-2xl border border-white/[0.06] bg-panel/80 p-5">
              <div className="label">week · lock screen</div>
              <div className="display mt-2 text-4xl">posters<span className="text-mute">.</span></div>
            </Link>
          </div>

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
