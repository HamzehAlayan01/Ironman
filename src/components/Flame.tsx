import { IconFlame } from "./icons";

/** Streak flame: lights at 1, flickers from 7, grows at 14, burns hot from 30. */
export function StreakFlame({ streak, size = 14 }: { streak: number; size?: number }) {
  if (streak <= 0) return null;
  const s = size + (streak >= 14 ? 2 : 0) + (streak >= 30 ? 2 : 0);
  return (
    <span
      className={`text-fire ${streak >= 7 ? "flame-live" : ""} ${streak >= 30 ? "flame-hot" : ""}`}
      title={streak >= 7 ? `${streak} green days in a row` : undefined}
    >
      <IconFlame size={s} />
    </span>
  );
}
