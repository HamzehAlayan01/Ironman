import { RaceMode } from "@/components/RaceMode";
import { getApp } from "@/lib/load";
import { KEY } from "@/lib/plan";

export default async function RacePage() {
  const { data } = await getApp();
  return <RaceMode paceS={data.settings.goal_pace_s} letterWritten={data.settings.letter_written} preview={data.today !== KEY.race} />;
}
