import { ShelfCover } from "@/components/Bookshelf";
import { spine, type Book } from "@/lib/read";
import { coverOf } from "@/lib/shelf";

/** A book's cover, or a plain one in its spine colour with the title set in serif. */
export function Cover({ book, className = "h-28 w-[4.5rem]" }: { book: Pick<Book, "title" | "author" | "cover" | "pages" | "kind">; className?: string; large?: boolean }) {
  // the shelf's cover — his chosen one, or the typeset cloth cover — scaled to the box
  return (
    <span className={`${className} relative block shrink-0`} style={{ containerType: "inline-size" }}>
      <ShelfCover b={coverOf(book)} className="bs-big" />
    </span>
  );
}

/** One spine on the shelf: colour from the title, thickness from the pages. */
export function Spine({ book }: { book: Pick<Book, "title" | "author" | "pages" | "kind" | "finished"> }) {
  const s = spine(book);
  return (
    <span
      title={`${book.title}${book.author ? ` — ${book.author}` : ""}${book.finished ? ` · ${book.finished}` : ""}`}
      className="relative flex h-40 shrink-0 items-center justify-center overflow-hidden rounded-[2px] shadow-[inset_-2px_0_0_rgba(0,0,0,.25),inset_2px_0_0_rgba(255,255,255,.06)] transition hover:-translate-y-1.5"
      style={{ width: s.width, background: s.color }}
    >
      <span
        className="whitespace-nowrap font-serif text-[10px]"
        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", maxHeight: "9.5rem", overflow: "hidden", textOverflow: "ellipsis", color: s.light ? "rgb(25 22 18 / .8)" : "rgb(241 236 226 / .85)" }}
      >
        {book.title}
      </span>
      {book.kind === "audio" && <span className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-white/50" />}
    </span>
  );
}
