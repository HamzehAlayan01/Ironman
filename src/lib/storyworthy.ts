// Ideas from *Storyworthy* by Matthew Dicks, explained in my own words (no text from the book). The room shows each
// one where it's used: capture, the coach, shaping, telling.

export type Tool = { id: string; name: string; line: string; how: string };
export type GuideSection = { id: string; title: string; intro: string; tools: Tool[] };

export const GUIDE: GuideSection[] = [
  {
    id: "daily",
    title: "Find stories every day",
    intro: "Most people think they have no stories. The book's answer: you have one almost every day — you just forget it by tomorrow.",
    tools: [
      {
        id: "homework",
        name: "Homework for Life",
        line: "Every evening, ask: if I had to tell a story from today, what would it be?",
        how: "Write one line about it — not the story, just enough to find it again. Dicks keeps his in a plain spreadsheet. Small is fine; most entries never become stories, and that's the point — you start noticing your life while it happens.",
      },
      {
        id: "flbw",
        name: "First, last, best, worst",
        line: "List your firsts, lasts, bests and worsts on one subject — cars, teachers, jobs, runs.",
        how: "Pick a subject and fill the four slots fast. Each answer is a memory with a built-in change in it. Use it when the daily line comes up empty.",
      },
      {
        id: "crash",
        name: "Crash and burn",
        line: "Write without stopping for ten minutes and follow whatever comes up.",
        how: "Start anywhere — the first memory that arrives. When another one pops up, jump to it. Don't judge, don't fix. Every now and then, a line in the mess is a story.",
      },
    ],
  },
  {
    id: "heart",
    title: "The heart of a story",
    intro: "A story isn't a list of things that happened. It's about one change.",
    tools: [
      {
        id: "five",
        name: "The five-second moment",
        line: "Every story is about a few seconds where something changed in you — a realisation, a decision, a shift.",
        how: "Find that moment first. Everything else in the story is there to make those seconds land. No moment of change → it's an anecdote, not a story (and that's fine; keep it as a day).",
      },
      {
        id: "opposite",
        name: "Start opposite to the end",
        line: "Once you know who you became, start the story as the opposite person.",
        how: "If it ends with 'I learned to ask for help', begin with the version of you who never would. The distance between the first and last line is what the listener feels.",
      },
      {
        id: "small",
        name: "Little stories, big stories",
        line: "Small moments often make better stories than big events.",
        how: "Big events (a wedding, an accident) tempt you to tell everything. A small moment — a look in a café, a sentence from a student — forces you to find the one thing that mattered.",
      },
      {
        id: "honest",
        name: "Don't make yourself the hero",
        line: "Audiences love a storyteller who looks small, wrong or scared — not one who wins.",
        how: "If the story makes you look great, look for the moment you were unsure or foolish. That's usually where it lives.",
      },
    ],
  },
  {
    id: "stakes",
    title: "Keep them listening (stakes)",
    intro: "The listener has to want to know what happens next. The book gives a handful of tools for that.",
    tools: [
      {
        id: "elephant",
        name: "The elephant",
        line: "Say early what the story is about — a need, a problem, a question the listener can see.",
        how: "Not the ending — the stakes. 'I had one week to learn to drive before the test' is an elephant in the room; now every scene is measured against it.",
      },
      {
        id: "backpack",
        name: "The backpack",
        line: "Tell the listener your plan before you try it.",
        how: "When they know what you're hoping for (and how it could go wrong), they carry that hope with you into the scene.",
      },
      {
        id: "breadcrumbs",
        name: "Breadcrumbs",
        line: "Hint at what's coming without giving it away.",
        how: "Drop small clues so the listener leans forward — then pay them off later.",
      },
      {
        id: "hourglass",
        name: "The hourglass",
        line: "Right before the important moment, slow down.",
        how: "Add detail, thoughts, seconds. When the listener most wants to know, make them wait a little — the moment lands harder.",
      },
      {
        id: "crystal",
        name: "The crystal ball",
        line: "Say what you thought would happen — and let it turn out otherwise.",
        how: "A prediction gives the listener something to wait for. It doesn't have to come true.",
      },
      {
        id: "butthen",
        name: "But and therefore, not and then",
        line: "Scenes should connect with 'but' or 'therefore', never just 'and then'.",
        how: "The book borrows this from the South Park writers. 'And then' is a list. 'But' adds trouble; 'therefore' adds cause. The draft checks count your 'and then's.",
      },
    ],
  },
  {
    id: "build",
    title: "Building it",
    intro: "How the story starts, moves and ends.",
    tools: [
      {
        id: "forward",
        name: "Start with forward movement",
        line: "Open with you doing something somewhere — not the weather, not 'so', not 'this is a story about'.",
        how: "'I'm standing at the bus stop with a cello case and no umbrella' puts the listener in a place, in motion. Context can come later, a sentence at a time.",
      },
      {
        id: "place",
        name: "Put every scene somewhere",
        line: "Each scene needs a physical place the listener can picture.",
        how: "A kitchen, a car, a lecture hall. When people can see where they are, they stop working to follow and start feeling.",
      },
      {
        id: "present",
        name: "Present tense, out loud",
        line: "Told aloud, present tense often pulls people in closer.",
        how: "'I walk in and he's already there' feels like now. Try both and keep what sounds like you.",
      },
      {
        id: "ending",
        name: "End on the change",
        line: "Finish at the moment you changed — not with a moral.",
        how: "Don't explain what it meant. Say where it left you and stop. The listener will understand.",
      },
    ],
  },
  {
    id: "tell",
    title: "Telling it",
    intro: "A story is something you say, not something you read.",
    tools: [
      {
        id: "dinner",
        name: "The dinner test",
        line: "Tell it the way you would to friends at dinner.",
        how: "No fancy words, no speech voice. If you wouldn't say it across a table, cut it or say it plainly.",
      },
      {
        id: "memorize",
        name: "Learn the first and last lines only",
        line: "Know your opening and closing sentences by heart; tell the middle from the scenes.",
        how: "Memorising the whole thing makes you sound like a recording. Know where you start, where you land, and the scenes in between.",
      },
      {
        id: "truth",
        name: "Don't add what didn't happen",
        line: "You may leave things out or squeeze time — never invent.",
        how: "Cutting a boring hour or merging two similar conversations keeps it true to how it felt. Adding a line nobody said makes it fiction. (This room's coach follows the same rule: it asks, it never writes for you.)",
      },
    ],
  },
];

const ALL = GUIDE.flatMap((s) => s.tools);
export const tool = (id: string): Tool => {
  const t = ALL.find((x) => x.id === id);
  if (!t) throw new Error(`No tool ${id}`);
  return t;
};
export const TOOL_IDS = ALL.map((t) => t.id);

/** First / last / best / worst subjects — one picked per day (steady), "another" for the next. */
export const FLBW_SUBJECTS = [
  "jobs", "teachers", "cars or car rides", "runs", "gifts", "trips", "phones", "friends you made", "nights out", "lectures you gave",
  "haircuts", "meals", "apartments or rooms", "times you got lost", "times you were late", "times you said sorry", "concerts", "exams",
  "days at school", "times you were proud of someone",
];
export function flbwFor(date: string): string[] {
  const k = Number(date.replaceAll("-", "")) % FLBW_SUBJECTS.length;
  return [...FLBW_SUBJECTS.slice(k), ...FLBW_SUBJECTS.slice(0, k)];
}

/** Openings the book warns against — a flag, never a rewrite. */
export function weakOpening(text: string | null): string | null {
  const first = (text ?? "").trim().split(/(?<=[.!?])\s+/)[0]?.toLowerCase() ?? "";
  if (!first) return null;
  if (/^so[,\s]/.test(first)) return "opens with “so” — try starting in motion, somewhere";
  if (/^(this is a story|this story is|let me tell you|i want to tell you|i('m| am) going to tell)/.test(first)) return "opens by announcing the story — just start it";
  if (/^(have you ever|do you know|imagine)\b/.test(first)) return "opens with a question to the listener — try putting them in a place instead";
  if (/^it was an? (\w+ )?(sunny|rainy|cold|hot|beautiful|warm|cloudy|snowy|windy|dark|quiet)\b/.test(first)) return "opens with the weather — what are you doing, and where?";
  return null;
}
