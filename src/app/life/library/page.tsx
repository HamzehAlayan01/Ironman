import Link from "next/link";
import { LifeLibrary } from "@/components/LifeLibrary";
import { getLife } from "@/lib/lifeData";

const VIEWS = [
  { v: "all", label: "every moment" },
  { v: "seeds", label: "story seeds" },
  { v: "themes", label: "what keeps coming back" },
] as const;

export default async function Library({ searchParams }: { searchParams: Promise<{ v?: string; k?: string }> }) {
  const { v, k } = await searchParams;
  const view = v === "seeds" || v === "themes" ? v : "all";
  const { entries } = await getLife();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 font-mono text-[13px]">
        {VIEWS.map((x) => (
          <Link key={x.v} href={x.v === "all" ? "/life/library" : `/life/library?v=${x.v}`} className={view === x.v ? "text-sheet underline decoration-ribbon decoration-2 underline-offset-4" : "l-on-desk hover:text-sheet"}>
            {x.label}
          </Link>
        ))}
        <Link href="/life/memory" className="ml-auto text-sheet/80 hover:text-sheet">
          + a story from any time
        </Link>
      </div>
      {entries.length ? (
        <LifeLibrary entries={entries} view={view} kind={k === "memory" || k === "day" ? k : undefined} />
      ) : (
        <div className="sheet px-6 py-6">
          <p className="font-literata text-lg text-quill">The shelf is empty for now.</p>
          <Link href="/life" className="l-btn mt-3 inline-block">
            write today&apos;s moment
          </Link>
        </div>
      )}
    </div>
  );
}
