import { NextResponse, type NextRequest } from "next/server";

/** Book lookup for the reading room: Open Library first (free, covers + page counts), Google Books as the fallback. */
export type FoundBook = { title: string; author: string | null; pages: number | null; cover: string | null; isbn: string | null };

async function openLibrary(q: string, isbn: string | null): Promise<FoundBook[]> {
  const url = isbn
    ? `https://openlibrary.org/search.json?isbn=${encodeURIComponent(isbn)}&limit=5&fields=title,author_name,number_of_pages_median,cover_i,isbn`
    : `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=title,author_name,number_of_pages_median,cover_i,isbn`;
  const r = await fetch(url, { headers: { "User-Agent": "hamzeh-second-brain/1.0" }, next: { revalidate: 86400 } });
  if (!r.ok) return [];
  const j = (await r.json()) as { docs?: { title?: string; author_name?: string[]; number_of_pages_median?: number; cover_i?: number; isbn?: string[] }[] };
  return (j.docs ?? []).map((d) => ({
    title: d.title ?? "Untitled",
    author: d.author_name?.[0] ?? null,
    pages: d.number_of_pages_median ?? null,
    cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : null,
    isbn: isbn ?? d.isbn?.find((x) => x.length === 13) ?? null,
  }));
}

async function googleBooks(q: string, isbn: string | null): Promise<FoundBook[]> {
  const key = process.env.GOOGLE_BOOKS_KEY ? `&key=${process.env.GOOGLE_BOOKS_KEY}` : "";
  const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(isbn ? `isbn:${isbn}` : q)}&maxResults=10${key}`, {
    next: { revalidate: 86400 },
  });
  if (!r.ok) return [];
  const j = (await r.json()) as {
    items?: { volumeInfo?: { title?: string; authors?: string[]; pageCount?: number; imageLinks?: { thumbnail?: string }; industryIdentifiers?: { type: string; identifier: string }[] } }[];
  };
  return (j.items ?? []).map(({ volumeInfo: v = {} }) => ({
    title: v.title ?? "Untitled",
    author: v.authors?.[0] ?? null,
    pages: v.pageCount ?? null,
    cover: v.imageLinks?.thumbnail?.replace(/^http:/, "https:") ?? null,
    isbn: isbn ?? v.industryIdentifiers?.find((x) => x.type === "ISBN_13")?.identifier ?? null,
  }));
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  const raw = (req.nextUrl.searchParams.get("isbn") ?? "").replace(/[^0-9X]/gi, "");
  const isbn = raw.length === 10 || raw.length === 13 ? raw : null;
  if (!q && !isbn) return NextResponse.json({ results: [] });
  try {
    let results = await openLibrary(q, isbn);
    // Google fills gaps: nothing found, or no page counts
    if (!results.length || results.every((b) => !b.pages)) {
      const g = await googleBooks(q, isbn);
      results = results.length ? results.map((b, i) => ({ ...b, pages: b.pages ?? g[i]?.pages ?? null, cover: b.cover ?? g[i]?.cover ?? null })) : g;
    }
    return NextResponse.json({ results: results.slice(0, 12) });
  } catch {
    return NextResponse.json({ results: [], error: "Book search is down — add it by hand." });
  }
}
