import Link from "next/link";
import { GUIDE } from "@/lib/storyworthy";

export const metadata = { title: "life · guide" };

/** Storyworthy (Matthew Dicks), explained in my own words — the same ideas the room shows where they're used. */
export default function Guide() {
  return (
    <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
      <nav className="h-fit space-y-1 font-mono text-[12px] lg:sticky lg:top-6">
        <div className="l-on-desk mb-2">the guide</div>
        {GUIDE.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="block text-sheet/70 hover:text-sheet">
            {s.title.toLowerCase()}
          </a>
        ))}
      </nav>
      <div className="space-y-5">
        <div className="sheet px-5 py-5 md:px-8 md:py-7">
          <div className="l-label">from storyworthy, by matthew dicks</div>
          <h2 className="mt-2 font-literata text-3xl font-semibold tracking-tight text-quill">A field guide to your own stories</h2>
          <p className="mt-2 max-w-2xl font-literata text-[16px] leading-relaxed text-quill/85">
            The book&apos;s main ideas, in my own words, short enough to reread on the bus. Each one also shows up in the room right where you&apos;d use
            it — under the coach&apos;s questions, beside the beats, before you tell it out loud. Read it once; come back when a story is stuck.
          </p>
          <p className="mt-3 font-mono text-[11px] text-pencil">
            the short version: write one line a day → find the five seconds that changed you → start as the opposite → keep them wanting to know →
            end on the change → tell it like you&apos;re at dinner.
          </p>
        </div>

        {GUIDE.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-6 space-y-3">
            <div>
              <h3 className="font-literata text-2xl font-semibold text-sheet">{s.title}</h3>
              <p className="l-on-desk font-literata text-[15px] italic">{s.intro}</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {s.tools.map((t) => (
                <article key={t.id} id={t.id} className="sheet scroll-mt-6 px-5 py-4">
                  <h4 className="font-literata text-[18px] font-semibold text-quill">{t.name}</h4>
                  <p className="mt-1 font-literata text-[15px] text-quill">{t.line}</p>
                  <p className="mt-2 font-literata text-[14px] italic leading-relaxed text-pencil">{t.how}</p>
                </article>
              ))}
            </div>
          </section>
        ))}

        <div className="sheet sheet-dim px-5 py-4 font-literata text-[14px] text-quill/85">
          These are summaries, not the book. If one idea clicks, the chapter behind it is worth reading — the examples are the best part.{" "}
          <Link href="/life" className="font-mono text-[12px] underline-offset-2 hover:underline">
            back to today →
          </Link>
        </div>
      </div>
    </div>
  );
}
