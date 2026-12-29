import "server-only";
import { cache } from "react";
import { addDays, todayISO, type ISODate } from "./dates";
import { isStatus, type Beats, type Coach, type Entry, type Telling, type Version } from "./life";
import { createClient, supabaseConfigured } from "./supabase/server";

export type LifeData = {
  demo: boolean;
  today: ISODate;
  entries: Entry[];
  weeks: { week: ISODate; pick: string | null; note: string | null }[];
  /** the life_* tables aren't there yet (the SQL hasn't been run) */
  missing: boolean;
};

const s = (v: unknown) => (v == null || v === "" ? null : String(v));
const arr = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
const obj = <T,>(v: unknown) => (v && typeof v === "object" ? (v as T) : ({} as T));

export function normEntry(r: Record<string, unknown>): Entry {
  return {
    id: String(r.id),
    kind: r.kind === "memory" ? "memory" : "day",
    happened: s(r.happened),
    date: String(r.date).slice(0, 10),
    title: s(r.title),
    body: s(r.body),
    time: s(r.time),
    place: s(r.place),
    people: arr(r.people),
    people_private: Boolean(r.people_private),
    emotions: arr(r.emotions),
    senses: s(r.senses),
    tags: arr(r.tags),
    status: isStatus(r.status) ? r.status : "none",
    retell: s(r.retell),
    coach: obj<Coach>(r.coach),
    beats: obj<Beats>(r.beats),
    story: s(r.story),
    spoken: s(r.spoken),
    updated_at: String(r.updated_at ?? ""),
  };
}

async function load(): Promise<LifeData> {
  if (!supabaseConfigured()) return demoLife();
  const db = await createClient();
  const [e, w] = await Promise.all([
    db.from("life_entries").select("*").order("date", { ascending: false }).limit(2000),
    db.from("life_weeks").select("week,pick,note").order("week", { ascending: false }).limit(120),
  ]);
  if (e.error || w.error) return { demo: false, today: todayISO(), entries: [], weeks: [], missing: true };
  return {
    demo: false,
    today: todayISO(),
    entries: (e.data ?? []).map(normEntry),
    weeks: (w.data ?? []).map((x) => ({ week: String(x.week).slice(0, 10), pick: s(x.pick), note: s(x.note) })),
    missing: false,
  };
}

export const getLife = cache(load);

/** One moment with its versions and rehearsals (recordings as short-lived signed links). */
export async function getMoment(id: string): Promise<{ entry: Entry; versions: Version[]; tellings: Telling[] } | null> {
  const life = await getLife();
  if (life.demo || life.missing) {
    const entry = life.entries.find((x) => x.id === id);
    if (!entry) return null;
    return { entry, versions: demoVersions(entry), tellings: [] };
  }
  const db = await createClient();
  const [e, v, t] = await Promise.all([
    db.from("life_entries").select("*").eq("id", id).maybeSingle(),
    db.from("life_versions").select("*").eq("entry_id", id).order("created_at", { ascending: false }),
    db.from("life_tellings").select("*").eq("entry_id", id).order("created_at", { ascending: false }),
  ]);
  if (!e.data) return null;
  const tellRows = t.data ?? [];
  const paths = tellRows.map((x) => s(x.audio)).filter((x): x is string => !!x);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await db.storage.from("r42k").createSignedUrls(paths, 3600);
    for (const x of signed ?? []) if (x.path && x.signedUrl) urls.set(x.path, x.signedUrl);
  }
  return {
    entry: normEntry(e.data),
    versions: (v.data ?? []).map((x) => ({
      id: String(x.id),
      entry_id: String(x.entry_id),
      label: s(x.label),
      story: s(x.story),
      spoken: s(x.spoken),
      beats: obj<Beats>(x.beats),
      created_at: String(x.created_at),
    })),
    tellings: tellRows.map((x) => ({
      id: String(x.id),
      entry_id: String(x.entry_id),
      date: String(x.date).slice(0, 10),
      seconds: x.seconds == null ? null : Number(x.seconds),
      audio: s(x.audio),
      review: obj<Record<string, "yes" | "not yet">>(x.review),
      note: s(x.note),
      url: x.audio ? urls.get(String(x.audio)) ?? null : null,
    })),
  };
}

// ---------------------------------------------------------------- demo: invented moments, nothing real

function demoLife(): LifeData {
  const today = process.env.DEMO_TODAY && /^\d{4}-\d{2}-\d{2}$/.test(process.env.DEMO_TODAY) ? process.env.DEMO_TODAY : todayISO();
  const base = (k: number, e: Partial<Entry>): Entry => ({
    id: `00000000-0000-4000-8000-${String(k).padStart(12, "0")}`,
    kind: "day",
    happened: null,
    date: addDays(today, -k),
    title: null, body: null, time: null, place: null, people: [], people_private: false, emotions: [], senses: null, tags: [],
    status: "none", retell: null, coach: {}, beats: {}, story: null, spoken: null, updated_at: `${addDays(today, -k)}T20:00:00Z`, ...e,
  });
  const entries: Entry[] = [
    base(1, { title: "The umbrella on the bus", body: "A woman on the 6 o'clock bus held her umbrella over a stranger's bag instead of her own hair. Neither of them said a word.", time: "evening", place: "the bus home", emotions: ["tender", "surprised"], tags: ["strangers", "commute"], status: "seed", senses: "rain on the window, the wet-wool smell" }),
    base(2, { title: "I didn't explain the bug", body: "A student asked why his code worked and I said 'I don't know yet — let's find out' instead of pretending. The room got quieter, in a good way.", time: "9 pm", place: "the lecture room", people: ["Karim"], emotions: ["nervous", "proud"], tags: ["teaching"], status: "progress", coach: { want: "To look like I always know.", obstacle: "I didn't know.", turn: "When I said 'I don't know yet' out loud.", before: "Teachers have to have the answer.", after: "Finding out together is the lesson." }, beats: { orient: "Tuesday night, 9 pm, forty minutes into a lecture.", turn: "'I don't know yet.'" }, story: "It was forty minutes into Tuesday's lecture when Karim's hand went up..." }),
    base(4, { title: "Last kilometre", body: "Kilometre 20 of the long run I stopped counting and just listened to my shoes.", place: "the park", emotions: ["calm", "free"], tags: ["running"], status: "ready", people: ["M."], people_private: true, story: "At kilometre twenty I stopped counting. It was the first time in a month the number didn't matter.", spoken: "So — kilometre twenty. I stop counting. And for the first time in a month, the number just... doesn't matter." }),
    base(6, { body: "Burnt the eggs during meal prep, ate them anyway.", tags: ["meal prep"], emotions: ["amused"] }),
    base(7, { title: "Grandpa's radio", body: "Heard the same station my grandfather used to play in the car; the call sign hasn't changed in twenty years.", place: "a taxi", emotions: ["tender", "sad"], tags: ["family", "music"], status: "seed" }),
    base(11, { body: "The cello case barely fit through the café door.", tags: ["music"], emotions: ["amused"] }),
    base(12, { title: "The kid with the chessboard", body: "A kid in the park beat me in eleven moves and then taught me the trap he used.", place: "the park", emotions: ["embarrassed", "amused"], tags: ["chess", "strangers"], status: "told" }),
    base(2, { id: "00000000-0000-4000-8000-000000000102", kind: "memory", happened: "summer 2009", title: "The bike with no brakes", body: "My cousin swore the bike had brakes. It didn't. I found out at the bottom of the hill, next to the bakery.", place: "the hill by the bakery", emotions: ["embarrassed", "amused"], tags: ["childhood", "family"], status: "seed" }),
    base(5, { id: "00000000-0000-4000-8000-000000000105", kind: "memory", happened: "first year of uni", title: "The wrong lecture hall", body: "I sat through forty minutes of a chemistry lecture before realising I study computer science.", place: "a lecture hall", emotions: ["embarrassed"], tags: ["uni"] }),
    base(34, { title: "Rain at the office", body: "Everyone stopped typing at the same moment when the first rain hit the skylight.", place: "the office", tags: ["work"], emotions: ["calm"], status: "seed" }),
  ];
  return { demo: true, today, entries, weeks: [], missing: false };
}

function demoVersions(e: Entry): Version[] {
  if (!e.story) return [];
  return [{ id: "00000000-0000-4000-9000-000000000001", entry_id: e.id, label: "first try", story: e.story.split(" ").slice(0, 12).join(" "), spoken: null, beats: {}, created_at: `${e.date}T21:00:00Z` }];
}
