// Short, dry, no exclamation marks. One quote per day, picked by date so it
// doesn't change on every refresh; some days get a quote that fits the plan.

import { addDays, diffDays, dow, type ISODate } from "./dates.ts";
import { isRamadan, KEY } from "./plan.ts";

export type Quote = { text: string; by?: string };

const GENERAL: Quote[] = [
  { text: "Until it's done, tell none." },
  { text: "You're not special. Work harder." },
  { text: "Nobody is coming." },
  { text: "Do it tired." },
  { text: "You said you would." },
  { text: "Don't negotiate with yourself." },
  { text: "Make it boring. Make it daily." },
  { text: "Nobody claps at 5 AM." },
  { text: "Earn the rest." },
  { text: "Slow is still forward." },
  { text: "Show up. Log it. Repeat." },
  { text: "The scale lies. The habits don't." },
  { text: "Quiet work." },
  { text: "Motivation is a guest. Discipline lives here." },
  { text: "Be the one who didn't quit." },
  { text: "Same road. Every day." },
  { text: "Only the disciplined ones in life are free.", by: "Eliud Kipchoge" },
  { text: "No human is limited.", by: "Eliud Kipchoge" },
  { text: "What stands in the way becomes the way.", by: "Marcus Aurelius" },
  { text: "We suffer more often in imagination than in reality.", by: "Seneca" },
  { text: "Who's gonna carry the boats?", by: "David Goggins" },
  { text: "It never gets easier, you just go faster.", by: "Greg LeMond" },
  { text: "من جدّ وجد، ومن زرع حصد." },
];

/**
 * The "deep" ones (his ask, 7 Dec: short, punchy, strong, deep — like Nietzsche's play-actor line). Real sources only,
 * standard translations; no internet misattributions (no "Aristotle" on habit, no fake Goggins). They join the ordinary
 * days' mix — he asked not to be shown the list, so they turn up on their own.
 */
const DEEP: Quote[] = [
  { text: "What? A great man? I always see merely the play-actor of his own ideal.", by: "Friedrich Nietzsche" },
  { text: "If we have our own why of life, we shall get along with almost any how.", by: "Friedrich Nietzsche" },
  { text: "One must still have chaos in oneself to be able to give birth to a dancing star.", by: "Friedrich Nietzsche" },
  { text: "The snake which cannot cast its skin has to die.", by: "Friedrich Nietzsche" },
  { text: "Sit as little as possible; credit no thought that was not born outdoors while one moved about freely.", by: "Friedrich Nietzsche" },
  { text: "Only thoughts reached by walking have value.", by: "Friedrich Nietzsche" },
  { text: "He who cannot obey himself is commanded.", by: "Friedrich Nietzsche" },
  { text: "Man is something that shall be overcome. What have you done to overcome him?", by: "Friedrich Nietzsche" },
  { text: "'I have done that,' says my memory. 'I cannot have done that,' says my pride. Eventually, memory yields.", by: "Friedrich Nietzsche" },
  { text: "Even the most courageous among us only rarely has the courage for that which he really knows.", by: "Friedrich Nietzsche" },
  { text: "You must be ready to burn yourself in your own flame; how could you rise anew if you have not first become ashes?", by: "Friedrich Nietzsche" },
  { text: "One thing is needful: to give style to one's character.", by: "Friedrich Nietzsche" },
  { text: "At dawn, when you have trouble getting out of bed, tell yourself: I have to go to work — as a human being.", by: "Marcus Aurelius" },
  { text: "Stop talking about what the good man is like, and just be one.", by: "Marcus Aurelius" },
  { text: "If it is not right, do not do it; if it is not true, do not say it.", by: "Marcus Aurelius" },
  { text: "It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.", by: "Seneca" },
  { text: "While we are postponing, life speeds by.", by: "Seneca" },
  { text: "Begin at once to live, and count each separate day as a separate life.", by: "Seneca" },
  { text: "Fire tests gold, suffering brave men.", by: "Seneca" },
  { text: "First say to yourself what you would be; and then do what you have to do.", by: "Epictetus" },
  { text: "If you want to improve, be content to be thought foolish and stupid.", by: "Epictetus" },
  { text: "No great thing is created suddenly.", by: "Epictetus" },
  { text: "No man is free who is not master of himself.", by: "Epictetus" },
  { text: "Character is destiny.", by: "Heraclitus" },
  { text: "From a certain point onward there is no longer any turning back. That is the point that must be reached.", by: "Franz Kafka" },
  { text: "In the midst of winter, I found there was, within me, an invincible summer.", by: "Albert Camus" },
  { text: "One must imagine Sisyphus happy.", by: "Albert Camus" },
  { text: "Let everything happen to you: beauty and terror. Just keep going. No feeling is final.", by: "Rainer Maria Rilke" },
  { text: "Life can only be understood backwards; but it must be lived forwards.", by: "Søren Kierkegaard" },
  { text: "Today is victory over yourself of yesterday; tomorrow is your victory over lesser men.", by: "Miyamoto Musashi" },
  { text: "If you want to run, run a mile. If you want to experience a different life, run a marathon.", by: "Emil Zátopek" },
  { text: "To give anything less than your best is to sacrifice the gift.", by: "Steve Prefontaine" },
  { text: "Everyone has a plan until they get punched in the mouth.", by: "Mike Tyson" },
  { text: "Discipline equals freedom.", by: "Jocko Willink" },
  { text: "على قدر أهل العزم تأتي العزائم", by: "Al-Mutanabbi" },
  { text: "إذا غامرتَ في شرفٍ مرومِ ... فلا تقنع بما دون النجومِ", by: "Al-Mutanabbi" },
  { text: "بقدر الكدّ تُكتسب المعالي ... ومن طلب العلا سهر الليالي", by: "Al-Shafi'i" },
  { text: "ومن لا يحبّ صعود الجبال ... يعش أبد الدهر بين الحفر", by: "Abu al-Qasim al-Shabbi" },
  { text: "وما نيل المطالب بالتمنّي ... ولكن تؤخذ الدنيا غلابا", by: "Ahmed Shawqi" },
];

const LONG_RUN: Quote[] = [
  { text: "The miles don't care how you feel." },
  { text: "Run the mile you're in." },
  { text: "Slow is still forward." },
  { text: "The fog lifts for those who keep moving." },
  { text: "It never gets easier, you just go faster.", by: "Greg LeMond" },
];

const RAMADAN: Quote[] = [
  { text: "Hungry and still here." },
  { text: "Discipline was always the point." },
  { text: "Nobody sees the 3 AM suhoor." },
  { text: "من صبر ظفر." },
];

const MISSED: Quote[] = [
  { text: "Never miss twice." },
  { text: "Yesterday is logged. Today isn't." },
  { text: "One bad day is data. Two is a pattern." },
];

const FRESH: Quote[] = [
  { text: "New week. Clean slate." },
  { text: "Nothing to make up for. Just today." },
  { text: "Start again. Quietly." },
];

const RACE_WEEK: Quote[] = [
  { text: "The work is done. Now trust it." },
  { text: "No human is limited.", by: "Eliud Kipchoge" },
  { text: "Until it's done, tell none." },
];

const PHASE_STARTS: ISODate[] = [KEY.ketoStart, KEY.ramadanStart, KEY.carbsBack, KEY.taper];

function shuffled(list: Quote[], seed: number): Quote[] {
  const all = [...list];
  let x = seed;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648), x / 2147483648);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

/**
 * Every quote once, in a fixed shuffled order: the collectible "cards". The deep ones are appended after the original
 * set (own shuffle), so cards he already collected keep their quotes.
 */
export const ALL_QUOTES: Quote[] = (() => {
  const seen = new Set<string>();
  const once = (q: Quote) => (seen.has(q.text) ? false : (seen.add(q.text), true));
  const first = [...GENERAL, ...LONG_RUN, ...RAMADAN, ...MISSED, ...FRESH, ...RACE_WEEK].filter(once);
  return [...shuffled(first, 7), ...shuffled(DEEP.filter(once), 11)];
})();

/** Shuffle-bag by date: every quote in a pool shows once before any repeats, in a fresh order each round. */
function pick(list: Quote[], seed: ISODate): Quote {
  const n = diffDays(seed, "2026-01-01");
  const round = Math.floor(n / list.length);
  const order = shuffled(list, 1000 + round * 31 + list.length);
  return order[((n % list.length) + list.length) % list.length];
}

const ORDINARY: Quote[] = [...GENERAL, ...DEEP];

/**
 * `own` = highlights he marked "use as a 42k quote card" in the reading room. They take every other ordinary day
 * (race week, a missed yesterday, Fridays and Saturdays keep their own pools).
 */
export function quoteFor(date: ISODate, opts: { missedYesterday?: boolean; own?: Quote[]; skip?: number } = {}): Quote {
  // "another" (his ask, 8 Dec): swap today's quote for one from the ordinary + deep pool, never the same one twice
  if (opts.skip && opts.skip > 0) {
    const base = quoteFor(date, { ...opts, skip: 0 });
    const alt = shuffled(ORDINARY, 5000 + diffDays(date, "2026-01-01")).filter((q) => q.text !== base.text);
    return alt[(opts.skip - 1) % alt.length];
  }
  if (date >= addDays(KEY.race, -6) && date <= KEY.race) return pick(RACE_WEEK, date);
  if (opts.missedYesterday) return pick(MISSED, date);
  if (dow(date) === 5) return pick(LONG_RUN, date); // Friday
  if (dow(date) === 6 || PHASE_STARTS.includes(date)) return pick(FRESH, date); // Saturday = new week
  if (opts.own?.length && diffDays(date, "2026-01-01") % 2 === 0) return pick(opts.own, date);
  if (isRamadan(date)) return pick(RAMADAN, date);
  return pick(ORDINARY, date);
}
