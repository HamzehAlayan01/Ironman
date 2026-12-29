import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryCard } from "@/components/LifeLibrary";
import { LifeCapture } from "@/components/LifeCapture";
import { BookTip } from "@/components/LifeBits";
import { promptsFor } from "@/lib/life";
import { getLife } from "@/lib/lifeData";

/** A story from any time — an old memory, not tied to the day it's written down. New until the first keystroke saves it. */
export default async function Memory({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const life = await getLife();
  const entry = id ? life.entries.find((e) => e.id === id && e.kind === "memory") ?? null : null;
  if (id && !entry) notFound();
  const others = life.entries.filter((e) => e.kind === "memory" && e.id !== id).slice(0, 4);

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        {!entry && (
          <p className="l-on-desk max-w-2xl font-literata text-[16px] italic">
            A story from any time — something from years ago that still comes back. It won&apos;t fill a day; it waits in the library with the rest.
          </p>
        )}
        <LifeCapture key={entry?.id ?? "new"} memory date={life.today} dayLabel={entry ? `a story from any time · written ${entry.date}` : "a story from any time"} entry={entry} prompts={promptsFor(life.today)} demo={life.demo} />
        {entry && (
          <Link href={`/life/m/${entry.id}`} className="l-btn inline-block">
            work on this story →
          </Link>
        )}
      </div>
      <aside className="space-y-4">
        <div className="sheet sheet-dim space-y-2 px-5 py-4">
          <div className="l-label">where old stories hide</div>
          <BookTip id="flbw" />
          <BookTip id="crash" />
          <BookTip id="small" />
        </div>
        {others.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-baseline justify-between font-mono text-[11px] l-on-desk">
              <span>other stories from any time</span>
              <Link href="/life/library?k=memory" className="underline-offset-2 hover:underline">
                all →
              </Link>
            </div>
            {others.map((e) => (
              <EntryCard key={e.id} e={e} />
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
