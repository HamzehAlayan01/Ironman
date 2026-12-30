import { spine, type Book } from "@/lib/read";

/** A book's cover, or a plain one in its spine colour with the title set in serif. */
export function Cover({ book, className = "h-28 w-[4.5rem]", large = false }: { book: Pick<Book, "title" | "author" | "cover" | "pages" | "kind">; className?: string; large?: boolean }) {
  if (book.cover)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={book.cover} alt="" className={`${className} shrink-0 rounded-sm object-cover shadow-[0_10px_24px_-10px_rgba(0,0,0,.9)]`} />;
  const s = spine(book);
  if (large)
    return (
      <span
        className={`${className} relative block shrink-0 overflow-hidden rounded-md shadow-[0_18px_40px_-16px_rgba(0,0,0,.95)]`}
        style={{ containerType: "inline-size", background: `linear-gradient(90deg, rgba(0,0,0,.35), transparent 10%), radial-gradient(120% 70% at 80% 0%, rgba(255,255,255,.14), transparent 60%), ${s.color}` }}
      >
        <span className="absolute inset-0 flex flex-col justify-between p-[9cqw]">
          <span className={`font-mono text-[length:6cqw] uppercase tracking-[0.25em] ${s.light ? "text-night/55" : "text-snow/55"}`}>{book.kind === "audio" ? "audiobook" : book.kind === "long" ? "long book" : "short book"}</span>
          <span>
            <span className={`block font-serif text-[length:14cqw] leading-[1.05] ${s.light ? "text-night" : "text-snow"}`}>{book.title}</span>
            <span className="mt-[6cqw] block h-px w-[28cqw] bg-lamp" />
            <span className={`mt-[4cqw] block font-mono text-[length:6.5cqw] ${s.light ? "text-night/70" : "text-snow/70"}`}>{book.author}</span>
          </span>
        </span>
      </span>
    );
  return (
      <span
        className={`${className} relative flex shrink-0 flex-col justify-between overflow-hidden rounded-md p-[9cqw] shadow-[0_18px_40px_-16px_rgba(0,0,0,.95)]`}
        style={{ containerType: "inline-size", background: `linear-gradient(90deg, rgba(0,0,0,.35), transparent 10%), radial-gradient(120% 70% at 80% 0%, rgba(255,255,255,.14), transparent 60%), ${s.color}` }}
      >
        <span className={`font-mono text-[6cqw] uppercase tracking-[0.25em] ${s.light ? "text-night/55" : "text-snow/55"}`}>{book.kind === "audio" ? "audiobook" : book.kind === "long" ? "long book" : "short book"}</span>
        <span>
          <span className={`block font-serif text-[14cqw] leading-[1.05] ${s.light ? "text-night" : "text-snow"}`}>{book.title}</span>
          <span className="mt-3 block h-px w-10 bg-lamp" />
          <span className={`mt-2 block font-mono text-[6.5cqw] ${s.light ? "text-night/70" : "text-snow/70"}`}>{book.author}</span>
        </span>
      </span>
    );
  return (
    <span
      className={`${className} flex shrink-0 flex-col justify-between rounded-sm p-1.5 shadow-[0_10px_24px_-10px_rgba(0,0,0,.9)]`}
      style={{ background: `linear-gradient(90deg, rgba(0,0,0,.25), transparent 12%), ${s.color}` }}
    >
      <span className={`line-clamp-4 font-serif text-[10px] leading-tight ${s.light ? "text-night" : "text-snow"}`}>{book.title}</span>
      <span className={`truncate font-mono text-[8px] ${s.light ? "text-night/60" : "text-snow/60"}`}>{book.author}</span>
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
        className={`whitespace-nowrap font-serif text-[10px] ${s.light ? "text-night/80" : "text-snow/80"}`}
        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", maxHeight: "9.5rem", overflow: "hidden", textOverflow: "ellipsis" }}
      >
        {book.title}
      </span>
      {book.kind === "audio" && <span className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-snow/50" />}
    </span>
  );
}
