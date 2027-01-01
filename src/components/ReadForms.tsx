"use client";


import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import {
  setCover,
  addBook,
  addEpisode,
  addHighlight,
  deleteBook,
  deleteEpisode,
  deleteHighlight,
  episodeDone,
  episodeForRun,
  pickEpisode,
  finishNotes,
  logEpisode,
  logReading,
  startEpisode,
  reviewHighlight,
  saveReadSettings,
  setBookStatus,
  startBook,
  toggle42k,
  updateBook,
} from "@/app/read/actions";
import type { FoundBook } from "@/app/api/read/books/route";
import type { CoverChoice } from "@/app/api/read/covers/route";
import type { FoundEpisode, FoundShow } from "@/app/api/read/podcasts/route";
import type { Book, BookKind, ReadSettings } from "@/lib/read";

export const rInput =
  "w-full rounded-xl border border-lilac/10 bg-black/[0.045] px-3 py-2.5 text-base font-semibold text-snow outline-none placeholder:text-snow/30 focus:border-lamp/70";
export const rBtn = "rounded-xl bg-snow px-4 py-2.5 text-sm font-bold text-night transition hover:bg-lilac active:scale-95 disabled:opacity-50";
export const ghost = "rounded-xl border border-lilac/15 px-3 py-2 text-xs font-bold text-snow/80 transition hover:border-lilac/40 hover:text-snow disabled:opacity-50";
export const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 font-mono text-xs transition active:scale-95 ${on ? "border-lamp bg-lamp font-bold text-night" : "border-lilac/15 text-snow/70 hover:border-lilac/40"}`;

type R = { ok: true } | { ok: false; error: string };

function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  function run(fn: () => Promise<R>, okText = "Saved", after?: () => void) {
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.error });
      if (r.ok) {
        after?.();
        try {
          navigator.vibrate?.(12);
        } catch {}
      }
    });
  }
  const note = msg && <p className={`font-mono text-xs ${msg.ok ? "text-gild" : "text-lilac"}`}>{msg.text}</p>;
  return { pending, run, note };
}

const unit = (b: Pick<Book, "kind">) => (b.kind === "audio" ? "min" : "p");

// ------------------------------------------------------------------ logging + the finish

/** "I'm on page …" or "+20". Reaching the last page opens the finish card. */
export function LogReading({ book }: { book: Book }) {
  // The page moves the moment you tap; the save runs behind it (like 42k's log). On a failed save it snaps back.
  const [, start] = useTransition();
  const [shown, addShown] = useOptimistic(book.current, (cur: number, next: number) => Math.min(book.pages, Math.max(cur, next)));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [page, setPage] = useState("");
  const [yesterday, setYesterday] = useState(false);
  const [finished, setFinished] = useState(false);
  const audio = book.kind === "audio";
  const unitWord = audio ? "minute" : "page";
  const submit = (p: { page?: number; pages?: number }) => {
    const target = p.page != null ? p.page : shown + (p.pages ?? 0);
    const reached = target >= book.pages;
    const y = yesterday;
    setPage("");
    setYesterday(false);
    if (reached) setFinished(true);
    try {
      navigator.vibrate?.(12);
    } catch {}
    start(async () => {
      addShown(target);
      const r = await logReading(book.id, { ...p, yesterday: y });
      if (r.ok) setMsg({ ok: true, text: `${unitWord} ${Math.min(target, book.pages)} saved` });
      else {
        setMsg({ ok: false, text: r.error });
        if (reached) setFinished(false);
      }
    });
  };
  if (finished) return <FinishCard book={book} />;
  return (
    <div className="space-y-2">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const v = Number(page);
          if (Number.isFinite(v) && v > shown) submit({ page: Math.min(v, book.pages) });
        }}
      >
        <input
          className={`${rInput} !py-2 tabular-nums`}
          inputMode="numeric"
          placeholder={`${unitWord} now (on ${shown} of ${book.pages})`}
          value={page}
          onChange={(e) => setPage(e.target.value.replace(/\D/g, ""))}
          aria-label={audio ? "minute you're at" : "page you're on"}
        />
        <button className={`${rBtn} !py-2`} disabled={!(Number(page) > shown)}>
          log
        </button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        {(audio ? [15, 30, 60] : [10, 20, 50]).map((x) => (
          <button key={x} type="button" className={chip(false)} onClick={() => submit({ pages: x })}>
            +{x}
            {audio ? " min" : ""}
          </button>
        ))}
        <button type="button" className={chip(yesterday)} onClick={() => setYesterday(!yesterday)}>
          yesterday
        </button>
      </div>
      <p className="font-mono text-[11px] tabular-nums text-snow/50">
        {unitWord} {shown} of {book.pages}
        {msg && <span className={msg.ok ? "text-gild" : "text-lilac"}> · {msg.text}</span>}
      </p>
    </div>
  );
}

/** The one moment in this room: a book finished. One idea, one change — both optional. */
export function FinishCard({ book }: { book: Pick<Book, "id" | "title" | "author" | "takeaway" | "change"> }) {
  const { pending, run, note } = useAction();
  const [idea, setIdea] = useState(book.takeaway ?? "");
  const [change, setChange] = useState(book.change ?? "");
  return (
    <div className="space-y-3 rounded-xl border border-lamp/40 bg-bridge/30 p-4">
      <p className="display text-4xl text-snow">
        finished<span className="text-lamp">.</span>
      </p>
      <p className="font-serif text-lg italic text-snow/85">{book.title}</p>
      <label className="block space-y-1">
        <span className="r-label">one idea worth keeping</span>
        <input className={rInput} value={idea} onChange={(e) => setIdea(e.target.value)} maxLength={280} />
      </label>
      <label className="block space-y-1">
        <span className="r-label">one thing I'll change</span>
        <input className={rInput} value={change} onChange={(e) => setChange(e.target.value)} maxLength={280} />
      </label>
      <div className="flex items-center justify-end gap-3">
        {note}
        <button className={rBtn} disabled={pending} onClick={() => run(() => finishNotes(book.id, idea, change), "Kept on the shelf")}>
          keep it
        </button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ adding books

function kindFor(pages: number | null): BookKind {
  return pages && pages > 450 ? "long" : "week";
}

declare global {
  interface Window {
    BarcodeDetector?: new (o: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
  }
}

/** Point the camera at the barcode on the back of a book (Chrome on Android reads it, nothing to install). */
function Scanner({ onIsbn, onClose }: { onIsbn: (isbn: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let stop = false;
    (async () => {
      try {
        if (!window.BarcodeDetector) throw new Error("This browser can't read barcodes — type the title instead.");
        const det = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a"] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        while (!stop) {
          const codes = await det.detect(video.current).catch(() => []);
          const isbn = codes.map((c) => c.rawValue).find((v) => /^97[89]\d{10}$/.test(v));
          if (isbn) {
            onIsbn(isbn);
            break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Camera unavailable");
      }
    })();
    return () => {
      stop = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onIsbn]);
  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-xl border border-lilac/15 bg-black">
        <video ref={video} className="h-48 w-full object-cover" muted playsInline />
        <span aria-hidden className="absolute inset-x-8 top-1/2 h-px bg-lamp shadow-[0_0_12px_#f2b45c]" />
      </div>
      {err && <p className="font-mono text-xs text-lilac">{err}</p>}
      <button type="button" className={ghost} onClick={onClose}>
        close camera
      </button>
    </div>
  );
}

/**
 * Pick a cover from the book's real editions (Open Library + Google Books), the plain typeset cover, or a pasted link.
 * Nothing is chosen for him.
 */
export function CoverPicker({ title, author, current, onPick }: { title: string; author: string | null; current: string | null; onPick: (url: string | null) => void }) {
  const [covers, setCovers] = useState<CoverChoice[] | null>(null);
  const [link, setLink] = useState("");
  useEffect(() => {
    if (!title.trim()) return;
    let live = true;
    setCovers(null);
    fetch(`/api/read/covers?title=${encodeURIComponent(title)}&author=${encodeURIComponent(author ?? "")}`)
      .then((r) => r.json())
      .then((j: { covers: CoverChoice[] }) => live && setCovers(j.covers ?? []))
      .catch(() => live && setCovers([]));
    return () => {
      live = false;
    };
  }, [title, author]);
  return (
    <div className="space-y-2">
      <div className="r-label">pick a cover</div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => onPick(null)}
          className={`flex h-28 w-[4.6rem] shrink-0 flex-col justify-between rounded-sm bg-bridge p-1.5 text-left transition ${!current ? "ring-2 ring-lamp" : "opacity-80 hover:opacity-100"}`}
        >
          <span className="line-clamp-4 font-serif text-[10px] leading-tight text-snow">{title}</span>
          <span className="font-mono text-[8px] text-snow/60">plain</span>
        </button>
        {covers === null && <span className="self-center font-mono text-[11px] text-snow/45">finding its editions…</span>}
        {covers?.map((c) => (
          <button
            key={c.url}
            type="button"
            title={c.from}
            onClick={() => onPick(c.url)}
            className={`h-28 w-[4.6rem] shrink-0 overflow-hidden rounded-sm transition ${current === c.url ? "ring-2 ring-lamp" : "opacity-85 hover:opacity-100"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.url} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = "none")} />
          </button>
        ))}
        {covers?.length === 0 && <span className="self-center font-mono text-[11px] text-snow/45">no editions found — plain, or paste a link</span>}
      </div>
      <div className="flex gap-2">
        <input className={`${rInput} !py-2 !text-sm`} placeholder="or paste an image link (https://…)" value={link} onChange={(e) => setLink(e.target.value)} />
        <button type="button" className={ghost} disabled={!/^https:\/\//.test(link)} onClick={() => (onPick(link), setLink(""))}>
          use
        </button>
      </div>
    </div>
  );
}

/** On a book's page: change its cover. */
export function ChangeCover({ book }: { book: Pick<Book, "id" | "title" | "author" | "cover"> }) {
  const { pending, run, note } = useAction();
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <button className={ghost} onClick={() => setOpen(!open)} disabled={pending}>
        {open ? "close covers" : "change cover"}
      </button>
      {open && <CoverPicker title={book.title} author={book.author} current={book.cover} onPick={(url) => run(() => setCover(book.id, url), "Cover changed", () => setOpen(false))} />}
      {note}
    </div>
  );
}

export function AddBook() {
  const { pending, run, note } = useAction();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<FoundBook[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [scan, setScan] = useState(false);
  const [canScan, setCanScan] = useState(false);
  const [f, setF] = useState({ title: "", author: "", pages: "", cover: "", isbn: "", kind: "week" as BookKind, start: false });
  const [picked, setPicked] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => setCanScan(typeof window !== "undefined" && !!window.BarcodeDetector), []);
  const search = async (params: string) => {
    setSearching(true);
    try {
      const r = await fetch(`/api/read/books?${params}`);
      const j = (await r.json()) as { results: FoundBook[] };
      setResults(j.results);
      return j.results;
    } catch {
      setResults([]);
      return [];
    } finally {
      setSearching(false);
    }
  };
  const pick = (b: FoundBook) => {
    // no cover is chosen for him: the picker below shows the real editions
    setF({ title: b.title, author: b.author ?? "", pages: b.pages ? String(b.pages) : "", cover: "", isbn: b.isbn ?? "", kind: kindFor(b.pages), start: false });
    setPicked(true);
    setResults(null);
  };
  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) search(`q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <input className={rInput} placeholder="search a title or author" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className={rBtn} disabled={searching || !q.trim()}>
          {searching ? "…" : "find"}
        </button>
        {canScan && (
          <button type="button" className={ghost} onClick={() => setScan(!scan)} aria-label="scan a barcode">
            scan
          </button>
        )}
      </form>
      {scan && (
        <Scanner
          onIsbn={async (isbn) => {
            setScan(false);
            const found = await search(`isbn=${isbn}`);
            if (found[0]) pick(found[0]);
            else setF((x) => ({ ...x, isbn }));
          }}
          onClose={() => setScan(false)}
        />
      )}
      {results && (
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {results.length === 0 && <li className="font-mono text-xs text-snow/50">Nothing found — fill it in below.</li>}
          {results.map((b, i) => (
            <li key={i}>
              <button className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left transition hover:bg-snow/5" onClick={() => pick(b)}>
                {b.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.cover} alt="" className="h-12 w-8 shrink-0 rounded-sm object-cover" />
                ) : (
                  <span className="h-12 w-8 shrink-0 rounded-sm bg-bridge" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-serif text-sm text-snow">{b.title}</span>
                  <span className="block truncate font-mono text-[11px] text-snow/50">
                    {b.author ?? "—"} · {b.pages ? `${b.pages} p` : "pages ?"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        ref={form}
        action={(fd) =>
          run(() => addBook(fd), f.start ? "On the desk" : "On the pile", () => {
            setF({ title: "", author: "", pages: "", cover: "", isbn: "", kind: "week", start: false });
            setPicked(false);
            setQ("");
          })
        }
        className="grid grid-cols-6 gap-2"
      >
        <input type="hidden" name="cover" value={f.cover} />
        {f.title && picked && (
          <div className="col-span-6">
            <CoverPicker title={f.title} author={f.author || null} current={f.cover || null} onPick={(url) => setF((x) => ({ ...x, cover: url ?? "" }))} />
          </div>
        )}
        <input type="hidden" name="isbn" value={f.isbn} />
        <input name="title" className={`${rInput} col-span-6`} placeholder="title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required />
        <input name="author" className={`${rInput} col-span-4`} placeholder="author" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
        {f.kind === "audio" ? (
          <>
            {/* audiobooks are typed in hours, stored in minutes */}
            <input type="hidden" name="pages" value={Math.round((Number(f.pages) || 0) * 60) || ""} />
            <input
              className={`${rInput} col-span-2 tabular-nums`}
              placeholder="hours"
              inputMode="decimal"
              value={f.pages}
              onChange={(e) => setF({ ...f, pages: e.target.value.replace(/[^\d.]/g, "") })}
              aria-label="length in hours"
              required
            />
          </>
        ) : (
          <input
            name="pages"
            className={`${rInput} col-span-2 tabular-nums`}
            placeholder="pages"
            inputMode="numeric"
            value={f.pages}
            onChange={(e) => setF({ ...f, pages: e.target.value.replace(/\D/g, ""), kind: kindFor(Number(e.target.value) || null) })}
            required
          />
        )}
        <input type="hidden" name="kind" value={f.kind} />
        <div className="col-span-6 flex flex-wrap gap-1.5">
          {(["week", "long", "audio"] as BookKind[]).map((k) => (
            <button type="button" key={k} className={chip(f.kind === k)} onClick={() => setF({ ...f, kind: k, pages: k === f.kind ? f.pages : "" })}>
              {k === "week" ? "short book" : k === "long" ? "long book" : "audiobook"}
            </button>
          ))}
        </div>
        <label className="col-span-4 flex items-center gap-2 text-sm text-snow/80">
          <input type="checkbox" name="start" checked={f.start} onChange={(e) => setF({ ...f, start: e.target.checked })} className="size-4 accent-[#f2b45c]" />
          start it now
        </label>
        <button className={`${rBtn} col-span-2`} disabled={pending || !f.title || !f.pages}>
          add
        </button>
        {note && <div className="col-span-6">{note}</div>}
      </form>
    </div>
  );
}

/** Pile → desk, desk → pile, drop, delete, and edit the finish date. */
export function BookActions({ book }: { book: Book }) {
  const { pending, run, note } = useAction();
  const [mode, setMode] = useState<null | "edit" | "delete">(null);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {book.status === "queue" && (
          <button className={ghost} disabled={pending} onClick={() => run(() => startBook(book.id), "On the desk")}>
            start
          </button>
        )}
        {book.status === "reading" && (
          <button className={ghost} disabled={pending} onClick={() => run(() => setBookStatus(book.id, "queue"), "Back on the pile")}>
            back to the pile
          </button>
        )}
        {book.status !== "done" && book.status !== "dropped" && (
          <button className={ghost} disabled={pending} onClick={() => run(() => setBookStatus(book.id, "dropped"), "Let go. That's allowed.")}>
            let it go
          </button>
        )}
        {book.status === "dropped" && (
          <button className={ghost} disabled={pending} onClick={() => run(() => setBookStatus(book.id, "queue"), "Back on the pile")}>
            back to the pile
          </button>
        )}
        <button className={ghost} onClick={() => setMode(mode === "edit" ? null : "edit")}>
          edit
        </button>
        <button className={ghost} onClick={() => setMode(mode === "delete" ? null : "delete")}>
          delete
        </button>
      </div>
      {mode === "delete" && (
        <button className={rBtn} disabled={pending} onClick={() => run(() => deleteBook(book.id), "Deleted")}>
          delete it and its log
        </button>
      )}
      {mode === "edit" && (
        <form action={(fd) => run(() => updateBook(fd), "Saved", () => setMode(null))} className="grid grid-cols-6 gap-2">
          <input type="hidden" name="id" value={book.id} />
          <input name="title" className={`${rInput} col-span-6`} defaultValue={book.title} required />
          <input name="author" className={`${rInput} col-span-4`} defaultValue={book.author ?? ""} placeholder="author" />
          <input name="pages" className={`${rInput} col-span-2`} defaultValue={book.pages} inputMode="numeric" required />
          <select name="kind" className={`${rInput} col-span-3`} defaultValue={book.kind}>
            <option value="week">short book</option>
            <option value="long">long book</option>
            <option value="audio">audiobook</option>
          </select>
          <input name="target" type="date" className={`${rInput} col-span-3`} defaultValue={book.target ?? ""} aria-label="finish by" />
          <button className={`${rBtn} col-span-6`} disabled={pending}>
            save
          </button>
        </form>
      )}
      {note}
    </div>
  );
}

// ------------------------------------------------------------------ the vault

export function HighlightForm({ books, defaultBook }: { books: Pick<Book, "id" | "title">[]; defaultBook?: string }) {
  const { pending, run, note } = useAction();
  const [kind, setKind] = useState("highlight");
  const [txt, setTxt] = useState("");
  const [to42k, setTo42k] = useState(false);
  return (
    <form
      action={(fd) => run(() => addHighlight(fd), to42k ? "In the vault — and on 42k's quote card" : "In the vault", () => (setTxt(""), setTo42k(false)))}
      className="space-y-2"
    >
      <div className="flex flex-wrap gap-1.5">
        {["highlight", "quote", "note", "thought"].map((k) => (
          <button type="button" key={k} className={chip(kind === k)} onClick={() => setKind(k)}>
            {k}
          </button>
        ))}
      </div>
      <input type="hidden" name="kind" value={kind} />
      <textarea
        name="text"
        className={`${rInput} min-h-24 font-serif !font-normal`}
        placeholder={kind === "thought" ? "what you're thinking" : "the line, word for word"}
        value={txt}
        onChange={(e) => setTxt(e.target.value)}
        required
      />
      <div className="grid grid-cols-6 gap-2">
        <select name="book_id" className={`${rInput} col-span-4`} defaultValue={defaultBook ?? ""} aria-label="book">
          <option value="">— no book</option>
          {books.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
            </option>
          ))}
        </select>
        <input name="page" className={`${rInput} col-span-2`} placeholder="page" inputMode="numeric" />
      </div>
      {kind !== "thought" && <input name="thought" className={rInput} placeholder="your thought on it (optional)" maxLength={1000} />}
      <label className="flex items-center gap-2 text-sm text-snow/80">
        <input type="checkbox" name="to_42k" checked={to42k} onChange={(e) => setTo42k(e.target.checked)} className="size-4 accent-[#f2b45c]" />
        also use it as a 42k quote card
      </label>
      <div className="flex items-center justify-end gap-3">
        {note}
        <button className={rBtn} disabled={pending || !txt.trim()}>
          keep it
        </button>
      </div>
    </form>
  );
}

export function ReviewButtons({ id, interval }: { id: string; interval: number }) {
  const { pending, run } = useAction();
  const [done, setDone] = useState<string | null>(null);
  if (done) return <span className="font-mono text-[11px] text-snow/40">{done}</span>;
  return (
    <span className="flex gap-2">
      <button className={ghost} disabled={pending} onClick={() => run(() => reviewHighlight(id, interval, false), "", () => setDone("back tomorrow"))}>
        again
      </button>
      <button className={ghost} disabled={pending} onClick={() => run(() => reviewHighlight(id, interval, true), "", () => setDone("kept"))}>
        keep
      </button>
    </span>
  );
}

export function HighlightActions({ id, to42k }: { id: string; to42k: boolean }) {
  const { pending, run, note } = useAction();
  const [sure, setSure] = useState(false);
  return (
    <span className="flex flex-wrap items-center gap-2">
      <button className={`${ghost} ${to42k ? "!border-lamp/60 !text-lilac" : ""}`} disabled={pending} onClick={() => run(() => toggle42k(id, !to42k), to42k ? "Off the quote card" : "On the quote card")}>
        {to42k ? "on 42k ✓" : "use on 42k"}
      </button>
      <button className={ghost} disabled={pending} onClick={() => (sure ? run(() => deleteHighlight(id), "Deleted") : setSure(true))}>
        {sure ? "sure?" : "delete"}
      </button>
      {note}
    </span>
  );
}

// ------------------------------------------------------------------ listening

const spotifySearch = (show: string | null, title: string) => `https://open.spotify.com/search/${encodeURIComponent([show, title].filter(Boolean).join(" "))}`;

export function PodcastFinder() {
  const { pending, run, note } = useAction();
  const [q, setQ] = useState("");
  const [shows, setShows] = useState<FoundShow[] | null>(null);
  const [eps, setEps] = useState<FoundEpisode[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [forRun, setForRun] = useState(false);
  const [manual, setManual] = useState({ show: "", title: "", minutes: "" });
  const get = async (params: string) => {
    setBusy(true);
    try {
      return await (await fetch(`/api/read/podcasts?${params}`)).json();
    } catch {
      return {};
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!q.trim()) return;
          setEps(null);
          setShows(((await get(`q=${encodeURIComponent(q.trim())}`)) as { shows?: FoundShow[] }).shows ?? []);
        }}
      >
        <input className={rInput} placeholder="find a podcast" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className={rBtn} disabled={busy || !q.trim()}>
          {busy ? "…" : "find"}
        </button>
      </form>
      <label className="flex items-center gap-2 text-sm text-snow/80">
        <input type="checkbox" checked={forRun} onChange={(e) => setForRun(e.target.checked)} className="size-4 accent-[#f2b45c]" />
        save it for a long run
      </label>
      {shows && !eps && (
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {shows.length === 0 && <li className="font-mono text-xs text-snow/50">Nothing found — add it by hand below.</li>}
          {shows.map((s) => (
            <li key={s.id}>
              <button
                className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left transition hover:bg-snow/5"
                onClick={async () => setEps(((await get(`show=${s.id}`)) as { episodes?: FoundEpisode[] }).episodes ?? [])}
              >
                {s.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.cover} alt="" className="size-10 shrink-0 rounded-md object-cover" />
                ) : (
                  <span className="size-10 shrink-0 rounded-md bg-bridge" />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm text-snow">{s.name}</span>
                  <span className="block truncate font-mono text-[11px] text-snow/50">{s.publisher}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {eps && (
        <div className="space-y-2">
          <button className="font-mono text-[11px] text-snow/50 hover:text-snow" onClick={() => setEps(null)}>
            ← shows
          </button>
          <ul className="max-h-96 space-y-1 overflow-y-auto">
            {eps.map((e, i) => (
              <li key={i} className="flex items-center gap-3 rounded-lg p-1.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-snow">{e.title}</span>
                  <span className="block font-mono text-[11px] text-snow/45">
                    {e.date ?? ""} {e.minutes ? `· ${e.minutes} min` : ""}
                  </span>
                </span>
                <button className={ghost} disabled={pending} onClick={() => run(() => addEpisode({ ...e, for_run: forRun }), "In the queue")}>
                  add
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <details>
        <summary className="cursor-pointer list-none font-mono text-[11px] text-snow/50 hover:text-snow">+ add by hand</summary>
        <form
          className="mt-2 grid grid-cols-6 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!manual.title.trim()) return;
            run(() => addEpisode({ show: manual.show, title: manual.title, minutes: Number(manual.minutes) || null, for_run: forRun }), "In the queue", () =>
              setManual({ show: "", title: "", minutes: "" }),
            );
          }}
        >
          <input className={`${rInput} col-span-6 sm:col-span-2`} placeholder="show" value={manual.show} onChange={(e) => setManual({ ...manual, show: e.target.value })} />
          <input className={`${rInput} col-span-4 sm:col-span-3`} placeholder="episode" value={manual.title} onChange={(e) => setManual({ ...manual, title: e.target.value })} />
          <input className={`${rInput} col-span-2 sm:col-span-1`} placeholder="min" inputMode="numeric" value={manual.minutes} onChange={(e) => setManual({ ...manual, minutes: e.target.value.replace(/\D/g, "") })} />
          <button className={`${rBtn} col-span-6`} disabled={pending}>
            add
          </button>
        </form>
      </details>
      {note}
    </div>
  );
}

/** "this week" — he picks the week's podcast himself; nothing is chosen for him. */
export function PickEpisode({ id, picked }: { id: string; picked: boolean }) {
  const { pending, run } = useAction();
  return (
    <button className={`${ghost} ${picked ? "!border-lamp/60 !text-lamp" : ""}`} disabled={pending} onClick={() => run(() => pickEpisode(id, !picked))}>
      {picked ? "this week ✓" : "pick for this week"}
    </button>
  );
}

export function EpisodeActions({ e }: { e: { id: string; show: string | null; title: string; url: string | null; status: "queue" | "done"; for_run: boolean; spotify?: boolean } }) {
  const { pending, run } = useAction();
  return (
    <span className="flex flex-wrap items-center gap-2">
      <a className={ghost} href={e.url && e.url.includes("spotify.com") ? e.url : spotifySearch(e.show, e.title)} target="_blank" rel="noreferrer">
        Spotify
      </a>
      <button className={`${ghost} ${e.status === "done" ? "!border-gild/50 !text-gild" : ""}`} disabled={pending} onClick={() => run(() => episodeDone(e.id, e.status !== "done"))}>
        {e.status === "done" ? "listened ✓" : "listened"}
      </button>
      {e.status === "queue" && (
        <button className={`${ghost} ${e.for_run ? "!border-lamp/60 !text-lilac" : ""}`} disabled={pending} onClick={() => run(() => episodeForRun(e.id, !e.for_run))}>
          {e.for_run ? "for a run ✓" : "for a run"}
        </button>
      )}
      {e.spotify ? (
        <span className="font-mono text-[10px] text-snow/35" title="Remove it from the playlist in Spotify">
          from your playlist
        </span>
      ) : (
        <button className={ghost} disabled={pending} onClick={() => run(() => deleteEpisode(e.id))} aria-label="remove">
          ×
        </button>
      )}
    </span>
  );
}

export function ReadSettingsForm({ s }: { s: ReadSettings }) {
  const { pending, run, note } = useAction();
  return (
    <form action={(fd) => run(() => saveReadSettings(fd))} className="grid grid-cols-3 gap-2">
      <label className="space-y-1">
        <span className="r-label">episodes</span>
        <input name="podcast_goal" type="number" min={0} max={20} className={rInput} defaultValue={s.podcast_goal} />
      </label>
      <label className="space-y-1">
        <span className="r-label">per</span>
        <select name="podcast_per" className={rInput} defaultValue={s.podcast_per}>
          <option value="week">week</option>
          <option value="month">month</option>
        </select>
      </label>
      <label className="space-y-1">
        <span className="r-label">books / year</span>
        <input name="year_books" type="number" min={0} max={500} className={rInput} defaultValue={s.year_books} />
      </label>
      <div className="col-span-3 flex items-center justify-end gap-3">
        {note}
        <button className={rBtn} disabled={pending}>
          save
        </button>
      </div>
    </form>
  );
}

/**
 * Start an episode (its length is split over 7 days) or log minutes listened. Episodes from his Spotify queue track
 * themselves from Spotify's play position, so the buttons fold away under "log by hand".
 */
export function EpisodeLog({ id, started, minutes, spotify }: { id: string; started: boolean; minutes: number | null; spotify?: boolean }) {
  const { pending, run, note } = useAction();
  const buttons = (
    <span className="flex flex-wrap gap-1.5">
      {!started && minutes && !spotify ? (
        <button className={chip(false)} disabled={pending} onClick={() => run(() => startEpisode(id), "Started — 7 days")}>
          start · {Math.ceil(minutes / 7)} min a day
        </button>
      ) : null}
      {[10, 20, 30].map((m) => (
        <button key={m} className={chip(false)} disabled={pending} onClick={() => run(() => logEpisode(id, m), `+${m} min`)}>
          +{m} min
        </button>
      ))}
    </span>
  );
  if (spotify)
    return (
      <details className="group space-y-1.5">
        <summary className="cursor-pointer list-none font-mono text-[11px] text-snow/50 hover:text-snow/80">
          tracks itself from Spotify · <span className="underline decoration-dotted underline-offset-2">log by hand</span>
        </summary>
        <div className="pt-1.5">{buttons}</div>
        {note}
      </details>
    );
  return (
    <div className="space-y-1.5">
      {buttons}
      {note}
    </div>
  );
}
