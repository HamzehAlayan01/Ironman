import Link from "next/link";
import { HighlightActions, HighlightForm } from "@/components/ReadForms";
import { getRead } from "@/lib/readData";

export const metadata = { title: "vault · read" };

export default async function Vault({ searchParams }: { searchParams: Promise<{ book?: string; kind?: string }> }) {
  const sp = await searchParams;
  const { data, titleOf } = await getRead();
  const { highlights, books } = data;
  const withHighlights = books.filter((b) => highlights.some((h) => h.book_id === b.id));
  const list = highlights.filter((h) => (!sp.book || h.book_id === sp.book) && (!sp.kind || h.kind === sp.kind));
  const on42k = highlights.filter((h) => h.to_42k).length;
  const pick = (k: string, v?: string) => {
    const p = new URLSearchParams();
    const next = { book: sp.book, kind: sp.kind, [k]: v };
    if (next.book) p.set("book", next.book);
    if (next.kind) p.set("kind", next.kind);
    const q = p.toString();
    return `/read/vault${q ? `?${q}` : ""}`;
  };
  const chip = (on: boolean) => `rounded-full border px-3 py-1 font-mono text-[11px] transition ${on ? "border-crimson bg-crimson text-parch" : "border-rose/15 text-parch/60 hover:border-rose/40"}`;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-4">
        <section id="new" className="r-card scroll-mt-6 p-5">
          <div className="r-label mb-3">keep a line</div>
          <HighlightForm books={books.filter((b) => b.status !== "dropped").map((b) => ({ id: b.id, title: b.title }))} defaultBook={sp.book ?? books.find((b) => b.status === "reading")?.id} />
        </section>
        <section className="r-card p-5">
          <div className="r-label">the vault</div>
          <p className="mt-2 font-mono text-xs text-parch/60">
            {highlights.length} kept · {on42k} on 42k&apos;s quote card · three come back each day on today.
          </p>
          <p className="mt-2 font-mono text-[11px] text-parch/40">Tip: long-press the app icon → “new highlight” jumps straight here.</p>
        </section>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          <Link href={pick("kind", undefined)} className={chip(!sp.kind)}>
            all
          </Link>
          {["highlight", "quote", "note", "thought"].map((k) => (
            <Link key={k} href={pick("kind", k)} className={chip(sp.kind === k)}>
              {k}s
            </Link>
          ))}
        </div>
        {withHighlights.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <Link href={pick("book", undefined)} className={chip(!sp.book)}>
              every book
            </Link>
            {withHighlights.map((b) => (
              <Link key={b.id} href={pick("book", b.id)} className={`${chip(sp.book === b.id)} max-w-52 truncate`}>
                {b.title}
              </Link>
            ))}
          </div>
        )}
        <ul className="space-y-3">
          {list.map((h) => {
            const b = h.book_id ? titleOf.get(h.book_id) : null;
            return (
              <li key={h.id} className="r-card p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="r-label">{h.kind}</span>
                  <span className="font-mono text-[10px] text-parch/35">{h.created}</span>
                </div>
                <p className="mt-2 font-serif text-xl leading-snug text-parch" dir="auto">
                  {h.kind === "thought" || h.kind === "note" ? h.text : `“${h.text}”`}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-parch/45">
                  {b ? `${b.title}${b.author ? ` — ${b.author}` : ""}` : "no book"}
                  {h.page ? ` · p. ${h.page}` : ""}
                </p>
                {h.thought && <p className="mt-2 border-l-2 border-crimson/40 pl-3 text-sm text-rose/80">{h.thought}</p>}
                <div className="mt-3">
                  <HighlightActions id={h.id} to42k={h.to_42k} />
                </div>
              </li>
            );
          })}
          {list.length === 0 && <li className="r-card p-5 font-serif italic text-parch/60">Nothing here yet. The first line you keep goes here.</li>}
        </ul>
      </div>
    </div>
  );
}
