import { CheckinForm, SettingsForm, SignOutButton, StrengthForm, StrengthList } from "@/components/forms";
import { Card, CardTitle } from "@/components/ui";
import { getApp } from "@/lib/load";

export default async function MorePage() {
  const { data } = await getApp();
  return (
    <>
      <Card>
        <CardTitle>🏋️ Strength — weekly top sets</CardTitle>
        <StrengthForm today={data.today} />
        <StrengthList logs={data.strength} />
      </Card>

      <Card>
        <CardTitle>📏 Check-ins</CardTitle>
        <CheckinForm today={data.today} checkins={data.checkins} />
      </Card>

      <Card>
        <CardTitle>⚙️ Settings</CardTitle>
        <SettingsForm settings={data.settings} />
        <details className="mt-3 text-xs text-mute">
          <summary className="cursor-pointer text-gem">How do I get Telegram reminders?</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-4">
            <li>Open the bot you set up for this app in Telegram and press Start.</li>
            <li>Message @userinfobot — it replies with your numeric id.</li>
            <li>Paste that id above and save. You&apos;ll get a nudge at 9 PM if the day isn&apos;t green, and a report every Saturday morning.</li>
          </ol>
        </details>
      </Card>

      <Card>
        <CardTitle>📲 Install on your phone</CardTitle>
        <p className="text-sm text-mute">
          In Chrome on Android: menu ⋮ → <b className="text-white">Add to Home screen</b> → Install. It opens full screen like a normal app.
        </p>
      </Card>

      {!data.demo && (
        <div className="space-y-2">
          <p className="text-center text-xs text-mute">Signed in as {data.email}</p>
          <SignOutButton />
        </div>
      )}
    </>
  );
}
