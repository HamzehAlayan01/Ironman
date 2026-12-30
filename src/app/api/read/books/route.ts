import { NextResponse, type NextRequest } from "next/server";
import { googleCover } from "@/lib/covers";

/**
 * Book lookup for the reading room. Open Library and Google Books are asked together, merged, de-duplicated and
 * ranked: the real book first (exact title, many editions), study guides / summaries / colouring books / manga
 * adaptations pushed out. Covers are only a first guess — the cover picker (`/api/read/covers`) offers real choices.
 */
export type FoundBook = { title: string; author: string | null; pages: number | null; cover: string | null; isbn: string | null };
type Scored = FoundBook & { score: number };

const NOISE = /\b(summary|study guide|sparknotes|cliffsnotes|workbook|coloring|colouring|analysis of|quicklet|abridged|graphic novel|manga|adapted|retold|for kids|illustrated classics|notebook|journal|trivia|quiz)\b/i;
const norm = (s: string) => s.toLowerCase().replace(/^(the|a|an)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();

function score(b: FoundBook, q: string, editions = 0): number {
  const t = norm(b.title);
  const nq = norm(q);
  let s = 0;
  if (t === nq) s += 50;
  else if (nq.includes(t) || t.includes(nq)) s += 25;
  if (b.author && nq.includes(norm(b.author).split(" ").pop() ?? "~")) s += 15;
  if (b.author) s += 5;
  if (b.pages) s += 5;
  if (b.cover) s += 3;
  s += Math.min(30, Math.log2(1 + editions) * 4);
  if (NOISE.test(b.title)) s -= 60;
  return s;
}

async function openLibrary(q: string, isbn: string | null): Promise<Scored[]> {
  const fields = "title,author_name,number_of_pages_median,cover_i,isbn,edition_count";
  const url = isbn
    ? `https://openlibrary.org/search.json?isbn=${encodeURIComponent(isbn)}&limit=5&fields=${fields}`
    : `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=15&fields=${fields}`;
  const r = await fetch(url, { headers: { "User-Agent": "hamzeh-second-brain/1.0" }, next: { revalidate: 86400 } });
  if (!r.ok) return [];
  const j = (await r.json()) as { docs?: { title?: string; author_name?: string[]; number_of_pages_median?: number; cover_i?: number; isbn?: string[]; edition_count?: number }[] };
  return (j.docs ?? []).map((d) => {
    const b: FoundBook = {
      title: d.title ?? "Untitled",
      author: d.author_name?.[0] ?? null,
      pages: d.number_of_pages_median ?? null,
      cover: d.cover_i && d.cover_i > 0 ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : null,
      isbn: isbn ?? d.isbn?.find((x) => x.length === 13) ?? null,
    };
    return { ...b, score: score(b, q, d.edition_count ?? 0) };
  });
}

async function googleBooks(q: string, isbn: string | null): Promise<Scored[]> {
  const key = process.env.GOOGLE_BOOKS_KEY ? `&key=${process.env.GOOGLE_BOOKS_KEY}` : "";
  const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(isbn ? `isbn:${isbn}` : q)}&printType=books&maxResults=15${key}`, {
    next: { revalidate: 86400 },
  });
  if (!r.ok) return [];
  const j = (await r.json()) as {
    items?: { volumeInfo?: { title?: string; authors?: string[]; pageCount?: number; imageLinks?: { thumbnail?: string }; industryIdentifiers?: { type: string; identifier: string }[]; language?: string } }[];
  };
  return (j.items ?? []).map(({ volumeInfo: v = {} }) => {
    const b: FoundBook = {
      title: v.title ?? "Untitled",
      author: v.authors?.[0] ?? null,
      pages: v.pageCount ?? null,
      cover: v.imageLinks?.thumbnail ? googleCover(v.imageLinks.thumbnail) : null,
      isbn: isbn ?? v.industryIdentifiers?.find((x) => x.type === "ISBN_13")?.identifier ?? null,
    };
    return { ...b, score: score(b, q) - (v.language && v.language !== "en" ? 10 : 0) };
  });
}


export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  const raw = (req.nextUrl.searchParams.get("isbn") ?? "").replace(/[^0-9X]/gi, "");
  const isbn = raw.length === 10 || raw.length === 13 ? raw : null;
  if (!q && !isbn) return NextResponse.json({ results: [] });
  try {
    const [ol, g] = await Promise.all([openLibrary(q, isbn).catch(() => []), googleBooks(q, isbn).catch(() => [])]);
    // merge: same title + author → one entry, missing pages/cover filled from the other source
    const out = new Map<string, Scored>();
    for (const b of [...ol, ...g]) {
      const k = `${norm(b.title)}|${norm(b.author ?? "")}`;
      const had = out.get(k);
      if (!had) out.set(k, b);
      else out.set(k, { ...had, pages: had.pages ?? b.pages, cover: had.cover ?? b.cover, isbn: had.isbn ?? b.isbn, score: Math.max(had.score, b.score) + 5 });
    }
    const results = [...out.values()].sort((a, b) => b.score - a.score).slice(0, 12).map(({ score: _s, ...b }) => (void _s, b));
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [], error: "Book search is down — add it by hand." });
  }
}
