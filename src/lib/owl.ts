// The owl's lines — his own voice, short and dry like the 42k quotes, no exclamation marks. Never words put in a real
// person's mouth. One line a day per mood, picked by date; tapping the owl shows the next one.

import type { OwlMood } from "./readPlan.ts";

export const OWL_LINES: Record<OwlMood, string[]> = {
  proud: [
    "Another lamp on the canal. I saw it light.",
    "Finished. Put it on the shelf where you can see it.",
    "That one is yours now. Nobody can unread it.",
    "The water looks brighter tonight.",
  ],
  happy: [
    "Good. The pages are turning.",
    "You read today. That's the whole trick.",
    "I'll keep the lamp warm for tomorrow.",
    "Same time tomorrow. Bring the book.",
    "Ten pages is a real day. Don't let anyone tell you otherwise.",
  ],
  calm: [
    "The book is where you left it.",
    "One chapter before the phone.",
    "The canal is quiet. Good night for reading.",
    "Short book on a busy day, long book on Friday. That's the deal.",
    "No rush. The white nights are long.",
  ],
  sleepy: [
    "It's been a few days. One page wakes me up.",
    "I fell asleep on the bookmark. Ten pages, then I'll stop complaining.",
    "The lamp's gone cold. You know how to light it.",
    "Read on the bus today. I'll count it.",
  ],
};

export function owlLines(mood: OwlMood, date: string): string[] {
  const list = OWL_LINES[mood];
  const k = Number(date.replaceAll("-", "")) % list.length;
  return [...list.slice(k), ...list.slice(0, k)];
}
