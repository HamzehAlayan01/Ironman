import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusDot } from "@/components/LifeBits";
import { Practice } from "@/components/LifePractice";
import { Coach, Shape, Versions } from "@/components/LifeWorkshop";
import { shownPeople, STATUS_WORD } from "@/lib/life";
import { getLife, getMoment } from "@/lib/lifeData";

const TABS = [
  { t: "coach", label: "find the story" },
  { t: "shape", label: "shape it" },
  { t: "versions", label: "versions" },
  { t: "practice", label: "tell it" },
] as const;
type Tab = (typeof TABS)[number]["t"];

const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).toLowerCase();

/** One moment's workshop: the original stays on the page the whole time; nothing here writes for him. */
export default async function Moment({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [life, m] = await Promise.all([getLife(), getMoment(id)]);
  if (!m) notFound();
  const { entry, versions, tellings } = m;
  const tab: Tab = TABS.some((x) => x.t === t)
    ? (t as Tab)
    : entry.status === "ready" || entry.status === "told"
      ? "practice"
      : entry.story || Object.values(entry.beats).some((x) => x?.trim())
        ? "shape"
        : "coach";
  const people = shownPeople(entry);
  const memoryHref = entry.kind === "memory" ? `/life/memory?id=${entry.id}` : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href={memoryHref ?? `/life?d=${entry.date}`} className="font-mono text-[11px] l-on-desk hover:text-sheet">
            ← {entry.kind === "memory" ? `a story from any time${entry.happened ? ` · ${entry.happened}` : ""}` : long(entry.date)}
          </Link>
          <h2 className="mt-1 font-literata text-3xl font-semibold tracking-tight text-sheet md:text-4xl">{entry.title || "an untitled moment"}</h2>
          <p className="mt-1 inline-flex items-center gap-2 font-mono text-[12px] l-on-desk">
            <StatusDot s={entry.status} /> {STATUS_WORD[entry.status]}
            {versions.length > 0 && <span>· {versions.length} kept version{versions.length > 1 ? "s" : ""}</span>}
            {tellings.length > 0 && <span>· told aloud {tellings.length}×</span>}
          </p>
        </div>
        <nav className="flex flex-wrap gap-1 rounded-md border border-sheet/10 bg-black/25 p-1 font-mono text-[13px]">
          {TABS.map((x) => (
            <Link key={x.t} href={`/life/m/${entry.id}?t=${x.t}`} className={`rounded px-3 py-1.5 transition ${tab === x.t ? "bg-sheet text-quill" : "text-sheet/65 hover:text-sheet"}`}>
              {x.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
        <aside className="h-fit xl:sticky xl:top-4">
          <details className="sheet sheet-dim group px-5 py-4" open>
            <summary className="cursor-pointer list-none">
              <span className="l-label">the moment, as you wrote it</span>
            </summary>
            <p className="l-veil mt-2 whitespace-pre-wrap font-literata text-[15px] leading-relaxed text-quill">{entry.body || "(nothing written yet)"}</p>
            <dl className="mt-3 space-y-1 font-mono text-[11px] text-pencil">
              {entry.happened && <div>happened · {entry.happened}</div>}
              {entry.time && <div>when · {entry.time}</div>}
              {entry.place && <div>where · {entry.place}</div>}
              {people.length > 0 && <div>who · {people.join(", ")}</div>}
              {entry.emotions.length > 0 && <div>felt · {entry.emotions.join(", ")}</div>}
              {entry.senses && <div className="font-literata text-[13px] italic">“{entry.senses}”</div>}
              {entry.retell && <div className="font-literata text-[13px] italic text-quill/80">note: {entry.retell}</div>}
            </dl>
            <Link href={memoryHref ?? `/life?d=${entry.date}`} className="mt-3 inline-block font-mono text-[11px] text-pencil underline-offset-2 hover:text-quill hover:underline">
              edit the original
            </Link>
          </details>
        </aside>

        <div>
          {tab === "coach" && <Coach entry={entry} demo={life.demo} />}
          {tab === "shape" && <Shape entry={entry} demo={life.demo} />}
          {tab === "versions" && <Versions entry={entry} versions={versions} demo={life.demo} />}
          {tab === "practice" && <Practice entry={entry} tellings={tellings} demo={life.demo} />}
        </div>
      </div>
    </div>
  );
}
