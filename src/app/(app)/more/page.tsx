import { BackgroundPicker, CheckinForm, SettingsForm, SignOutButton, StrengthForm, StrengthList } from "@/components/forms";
import { Card, CardTitle, PageTitle } from "@/components/ui";
import { getApp } from "@/lib/load";

export default async function MorePage() {
  const { data, game } = await getApp();
  return (
    <>
      <PageTitle title="more" sub="strength · check-ins · settings" />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardTitle>strength · weekly top sets</CardTitle>
            <StrengthForm today={data.today} />
            <StrengthList logs={data.strength} />
          </Card>

          <Card>
            <CardTitle>check-ins</CardTitle>
            <CheckinForm today={data.today} checkins={data.checkins} />
          </Card>
        </div>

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
