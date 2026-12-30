import { NextResponse, type NextRequest } from "next/server";
import { googleCover } from "@/lib/covers";

/**
 * Cover choices for one book (his ask, 30 Dec: "I've never seen this cover"): the covers of its real editions on Open
 * Library (English editions first, most-printed work first) and Google Books' editions. He picks one — or the plain
 * typeset cover. Nothing is chosen for him.
 */
export type CoverChoice = { url: string; from: "Open Library" | "Google Books" };

async function openLibrary(title: string, author: string): Promise<CoverChoice[]> {
  const s = await fetch(
    `https://openlibrary.org/search.json?title=${encodeURIComponent(title)}${author ? `&author=${encodeURIComponent(author)}` : ""}&limit=5&fields=key,title,edition_count`,
    { headers: { "User-Agent": "hamzeh-second-brain/1.0" }, next: { revalidate: 86400 } },
  );
  if (!s.ok) return [];
  const docs = ((await s.json()) as { docs?: { key?: string; edition_count?: number }[] }).docs ?? [];
  const work = [...docs].sort((a, b) => (b.edition_count ?? 0) - (a.edition_count ?? 0))[0];
  if (!work?.key) return [];
  const e = await fetch(`https://openlibrary.org${work.key}/editions.json?limit=80`, { headers: { "User-Agent": "hamzeh-second-brain/1.0" }, next: { revalidate: 86400 } });
  if (!e.ok) return [];
  const entries = ((await e.json()) as { entries?: { covers?: number[]; languages?: { key?: string }[] }[] }).entries ?? [];
  const english = (x: { languages?: { key?: string }[] }) => !x.languages?.length || x.languages.some((l) => l.key === "/languages/eng");
  const ids = [...entries.filter(english), ...entries.filter((x) => !english(x))].flatMap((x) => (x.covers ?? []).filter((id) => id > 0).slice(0, 1));
  return [...new Set(ids)].slice(0, 16).map((id) => ({ url: `https://covers.openlibrary.org/b/id/${id}-L.jpg`, from: "Open Library" as const }));
}

async function google(title: string, author: string): Promise<CoverChoice[]> {
  const key = process.env.GOOGLE_BOOKS_KEY ? `&key=${process.env.GOOGLE_BOOKS_KEY}` : "";
  const q = `intitle:${title}${author ? ` inauthor:${author}` : ""}`;
  const r = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&printType=books&langRestrict=en&maxResults=20${key}`, { next: { revalidate: 86400 } });
  if (!r.ok) return [];
  const items = ((await r.json()) as { items?: { volumeInfo?: { imageLinks?: { thumbnail?: string } } }[] }).items ?? [];
  const urls = items.map((i) => i.volumeInfo?.imageLinks?.thumbnail).filter((u): u is string => !!u).map(googleCover);
  return [...new Set(urls)].slice(0, 10).map((url) => ({ url, from: "Google Books" as const }));
}

export async function GET(req: NextRequest) {
  const title = (req.nextUrl.searchParams.get("title") ?? "").trim().slice(0, 160);
  const author = (req.nextUrl.searchParams.get("author") ?? "").trim().slice(0, 100);
  if (!title) return NextResponse.json({ covers: [] });
  const [ol, g] = await Promise.all([openLibrary(title, author).catch(() => []), google(title, author).catch(() => [])]);
  // alternate the two sources so both show in the first row
  const covers: CoverChoice[] = [];
  for (let i = 0; i < Math.max(ol.length, g.length); i++) {
    if (ol[i]) covers.push(ol[i]);
    if (g[i]) covers.push(g[i]);
  }
  return NextResponse.json({ covers: covers.slice(0, 24) });
}
