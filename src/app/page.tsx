import Link from "next/link";
import { Hood } from "@/components/Hood";
import { diffDays, dow, TZ } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { jd } from "@/lib/money";
import { getMoney } from "@/lib/moneyData";
import { getRead } from "@/lib/readData";
import { getCello } from "@/lib/celloData";
import { cardPool, nextUp, session } from "@/lib/cello/path";
import { KEY, planFor } from "@/lib/plan";
import { getY27 } from "@/lib/y27Data";
import { getLife } from "@/lib/lifeData";

export const dynamic = "force-dynamic";

/**
 * The umbrella: one home, a room per part of life. 42k is the first room; the rest are planned
 * (SECOND-BRAIN.md). Each room keeps its own look — the house is the dark fog.
 */
export default async function Home() {
  const [{ data, game }, money, read, cello, y27, life] = await Promise.all([getApp(), getMoney(), getRead(), getCello(), getY27(), getLife()]);
  const lifeToday = life.entries.find((e) => e.kind === "day" && e.date === life.today) ?? null;
  const lifeLast = life.entries[0] ?? null;
  const lifeSeeds = life.entries.filter((e) => e.status === "seed" || e.status === "progress" || e.status === "ready").length;
  const y27Next = y27.next[0] ?? null;
  const heardSet = new Set([...cello.heard.values()].filter((h) => h.heard_on).map((h) => h.lecture_id));
  const celloNext = nextUp(heardSet);
  const celloCards = session(cardPool(heardSet, cello.mine), cello.cards, cello.today, cello.newToday).queue.length;
  const book = read.reading[0] ?? null;
  const wk = money.week;
  const weekly = money.data.settings.weekly;
  const today = data.today;
  const p = planFor(today);
  const days = Math.max(0, diffDays(KEY.race, today));
  const r = game.results[today];
  const when = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(`${today}T12:00:00Z`));
  const todayBits = [p.liftPlanned ? p.lift.replace(/\s*\(.*?\)/g, "").replace(/\s*·.*$/, "") : null, p.km ? `${p.run.split(" — ")[0]} · ${p.km} km` : null].filter(Boolean);

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(120%_70%_at_50%_0%,#0d1116_0%,#020304_65%)]" />
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />

      <main className="stagger relative z-10 mx-auto w-full max-w-5xl space-y-8 px-4 pb-16 pt-10 md:px-8 md:pt-16">
        {data.demo && <p className="font-mono text-[11px] text-fog">demo mode — sample data, nothing is saved</p>}
        <header className="flex items-end justify-between gap-4">
          <div>
            <h1 className="reveal display text-[3.6rem] text-white md:text-8xl">
              hamzeh<span className="text-mute">.</span>
            </h1>
            <p className="mt-2 font-mono text-xs tracking-wide text-mute md:text-sm">{when.toLowerCase()} · one room at a time</p>
          </div>
          <Hood pose="stand" size={44} />
        </header>

        {/* today across the house — only 42k feeds it for now */}
        <section className="rounded-2xl border border-white/[0.06] bg-panel/70 p-4 backdrop-blur-sm md:p-5">
          <div className="label mb-3">today</div>
          <ul className="space-y-1.5 font-mono text-sm text-fog">
            <li>
              <span className="text-mute">42k </span>
              <span className="text-white">{todayBits.length ? todayBits.join(" · ") : "rest — walk and stretch"}</span>
              {r ? <span className="text-mute"> · {r.score}/7 logged</span> : null}
            </li>
            <li>
              <span className="text-mute">money </span>
              <span className="text-white">
                {wk.left >= 0 ? `${jd(wk.left)} / ${jd(weekly)} JD left this week` : `${jd(-wk.left)} JD over this week`}
              </span>
              {money.cycle.daysLeft <= 3 ? <span className="text-mute"> · payday in {money.cycle.daysLeft}</span> : null}
            </li>
            <li>
              <span className="text-mute">read </span>
              <span className="text-white">
                {book
                  ? book.today.readingDay && book.today.pages > 0
                    ? `${book.today.pages} pages of ${book.book.title}`
                    : `${book.book.title} — today's pages are read`
                  : "nothing on the desk — pick a book"}
              </span>
            </li>
            <li>
              <span className="text-mute">cello </span>
              <span className="text-white">{celloNext ? `next: ${celloNext.title}` : "all 120 lectures heard"}</span>
              {celloCards ? <span className="text-mute"> · {celloCards} cards</span> : null}
            </li>
            <li>
              <span className="text-mute">2027 </span>
              <span className="text-white">
                {y27Next ? `next: ${y27Next.title}` : y27.goals.length ? `${y27.active.length} goals in the sky` : "an empty sky — load your list"}
              </span>
              {y27.year.phase === "before" ? <span className="text-mute"> · {y27.year.left} days to go</span> : null}
            </li>
            <li>
              <span className="text-mute">life </span>
              <span className="text-white">
                {life.missing ? "run the life SQL to open the room" : lifeToday ? `today's moment is kept${lifeToday.title ? ` — ${lifeToday.title}` : ""}` : "nothing kept yet today — one sentence is enough"}
              </span>
              {lifeSeeds ? <span className="text-mute"> · {lifeSeeds} story seeds</span> : null}
            </li>
          </ul>
        </section>

        {[6, 0, 1].includes(dow(today)) && (
          <Link
            href="/saturday"
            className="group relative block overflow-hidden rounded-2xl border border-[#ffb36b]/40 bg-[radial-gradient(80%_120%_at_50%_-30%,rgba(255,179,107,.35),transparent_70%),linear-gradient(180deg,#1a1426,#0b0b14)] p-5 transition hover:-translate-y-0.5 hover:border-[#ffb36b]/70"
          >
            <span className="flex items-end justify-between gap-3">
              <span>
                <span className="display block text-4xl text-white">
                  saturday<span className="text-[#ffb36b]">.</span>
                </span>
                <span className="mt-1 block font-mono text-[11px] text-white/60">
                  {dow(today) === 6 ? "the week in ten minutes — body, money, read, life, 2027" : "still open — the week in ten minutes"}
                </span>
              </span>
              <span className="font-mono text-xs text-[#ffb36b] transition group-hover:translate-x-0.5">begin →</span>
            </span>
          </Link>
        )}

        <section>
          <div className="label mb-3">rooms</div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {/* 42k — live */}
            <Link
              href="/42k"
              className="lit group relative col-span-full flex min-h-40 flex-col justify-between overflow-hidden rounded-2xl md:min-h-52 border border-white/10 bg-[linear-gradient(180deg,#0b1015_0%,#05070a_100%)] p-5 lg:col-span-2"
            >
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-[radial-gradient(60%_100%_at_50%_100%,rgba(255,207,150,.14),transparent)]" />
              <span aria-hidden className="absolute bottom-0 left-1/2 h-24 w-[38%] -translate-x-1/2 bg-[linear-gradient(180deg,transparent,rgba(255,255,255,.05))] [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]" />
              <span className="relative flex items-start justify-between">
                <span className="display text-6xl text-white md:text-7xl">
                  42k<span className="text-mute">.</span>
                </span>
              </span>
              <span className="relative mt-6 flex flex-wrap items-end justify-between gap-3 font-mono text-xs text-fog">
                <span>
                  <span className="block text-2xl font-bold tabular-nums text-white">{days} days</span>
                  to the marathon · {game.streak} day streak
                </span>
                <span className="text-mute transition group-hover:text-white">enter →</span>
              </span>
            </Link>

            {/* 2027 — "night almanac" (22 Dec): the year as a star chart — live */}
            <Link
              href="/2027"
              className="group relative flex min-h-40 flex-col justify-between overflow-hidden rounded-2xl md:min-h-52 border border-[#d8b46a]/25 bg-[radial-gradient(90%_50%_at_50%_120%,rgba(236,138,94,.22),transparent_70%),radial-gradient(70%_60%_at_100%_0%,rgba(27,37,66,.9),transparent_70%),linear-gradient(180deg,#070b18,#04060c)] p-5 transition hover:-translate-y-0.5 hover:border-[#d8b46a]/60"
            >
              <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
                {[[40, 30], [92, 64], [150, 22], [210, 48], [268, 18], [330, 58], [372, 30], [120, 110], [300, 120], [60, 150], [250, 160], [360, 170]].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r={i % 4 ? 0.9 : 1.5} fill={i % 5 ? "#f1e9d6" : "#d8b46a"} fillOpacity={i % 3 ? 0.45 : 0.8} />
                ))}
                <circle cx="330" cy="-40" r="140" fill="none" stroke="#d8b46a" strokeOpacity="0.1" />
                <circle cx="330" cy="-40" r="180" fill="none" stroke="#d8b46a" strokeOpacity="0.06" />
              </svg>
              <span className="relative flex items-start justify-between">
                <span className="y-title text-5xl text-[#f1e9d6] md:text-6xl">
                  2027<span className="text-[#d8b46a]">.</span>
                </span>
              </span>
              <span className="relative mt-4 space-y-1.5 md:mt-6 md:space-y-2">
                <span className="block truncate font-instrument text-base italic text-[#f1e9d6]/90 md:text-lg">
                  {y27.year.phase === "before" ? `${y27.year.left} days to the first page` : y27.year.phase === "in" ? `day ${y27.year.day} of 365` : "the year is written"}
                </span>
                <span className="flex items-center justify-between gap-2 font-mono text-[10px] md:text-[11px] text-[#f1e9d6]/50">
                  <span>
                    {y27.active.length} goals · {y27.count.milestones}/{y27.count.milestonesAll} milestones
                  </span>
                  <span className="hidden transition md:inline group-hover:text-[#f1e9d6]">enter →</span>
                </span>
              </span>
            </Link>

            {/* Read — "white nights" (his pick, 29 Dec): a canal at dusk, one lamp per finished book — live */}
            <Link
              href="/read"
              className="group relative flex min-h-40 flex-col justify-between overflow-hidden rounded-2xl md:min-h-52 border border-[#b9a6ff]/25 bg-[radial-gradient(90%_45%_at_50%_75%,rgba(201,167,199,.22),transparent_70%),linear-gradient(180deg,#0f1220,#2a2f52_62%,#121630_63%,#0c0f1d)] p-5 transition hover:-translate-y-0.5 hover:border-[#b9a6ff]/50"
            >
              <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-[44%] h-3 w-full" viewBox="0 0 400 12" preserveAspectRatio="none">
                {/* lamps along the bank, lit for the books finished on the 2027 list */}
                {[...Array(12)].map((_, i) => (
                  <circle key={i} cx={20 + i * 33} cy={6} r="2.6" fill={i < Math.round(((read.list.progress.lamps || 0) / 36) * 12) ? "#f2b45c" : "#a7a9c9"} fillOpacity={i < Math.round(((read.list.progress.lamps || 0) / 36) * 12) ? 1 : 0.25} />
                ))}
              </svg>
              <span className="relative flex items-start justify-between">
                <span className="display text-4xl text-snow md:text-5xl">
                  read<span className="text-lamp">.</span>
                </span>
              </span>
              <span className="relative mt-4 space-y-1.5 md:mt-6 md:space-y-2">
                <span className="block truncate font-serif text-base italic text-snow/90 md:text-lg">{book ? book.book.title : "the desk is empty"}</span>
                <span className="flex items-center justify-between gap-2 font-mono text-[10px] md:text-[11px] text-snow/50">
                  <span>
                    {read.list.has ? `${read.list.progress.done} of ${read.list.progress.total} on the 2027 list` : `${read.rhythm.booksYear} books this year`} · chapter {read.rhythm.chapter.roman}
                  </span>
                  <span className="hidden transition md:inline group-hover:text-snow">enter →</span>
                </span>
              </span>
            </Link>

            {/* Life — "lamp-lit desk" (29 Dec): walnut at night, a cream sheet, ink, a ribbon-red full stop — live */}
            <Link
              href="/life"
              className="group relative flex min-h-40 flex-col justify-between overflow-hidden rounded-2xl md:min-h-52 border border-[#f4eddf]/15 bg-[radial-gradient(70%_60%_at_90%_0%,rgba(255,190,110,.2),transparent_70%),repeating-linear-gradient(91deg,rgba(255,255,255,.015)_0_2px,transparent_2px_9px),linear-gradient(170deg,#221a12,#0f0b08)] p-5 transition hover:-translate-y-0.5 hover:border-[#f4eddf]/35"
            >
              <span className="flex items-start justify-between">
                <span className="font-literata text-4xl font-semibold tracking-tight text-[#f4eddf] md:text-5xl">
                  life<span className="text-[#a8382a]">.</span>
                </span>
              </span>
              <span className="mt-4 space-y-1.5 md:mt-6 md:space-y-2">
                <span className="sheet line-clamp-2 block rotate-[-0.6deg] px-2.5 py-1.5 font-literata text-[12.5px] leading-snug md:line-clamp-none md:px-3 md:py-2 md:text-[14px] !text-[#2a231c] transition group-hover:rotate-0">
                  {lifeToday ? (lifeToday.title ?? (lifeToday.body ?? "").slice(0, 90)) : lifeLast ? "today's page is still blank." : "one moment a day. a sentence is enough."}
                </span>
                <span className="flex items-center justify-between gap-2 font-mono text-[10px] md:text-[11px] text-[#f4eddf]/50">
                  <span>{life.entries.length ? `${life.entries.length} moments · ${lifeSeeds} seeds` : "a moment a day · stories worth telling"}</span>
                  <span className="hidden transition md:inline group-hover:text-[#f4eddf]">enter →</span>
                </span>
              </span>
            </Link>

            {/* Cello — "burnt wood" (his ask, 14 Dec): char, walnut, amber, brass staff lines — live */}
            <Link
              href="/cello"
              className="group relative flex min-h-40 flex-col justify-between overflow-hidden rounded-2xl md:min-h-52 border border-[#c4a46c]/25 bg-[radial-gradient(70%_60%_at_15%_0%,rgba(200,135,58,.22),transparent_70%),repeating-linear-gradient(92deg,rgba(0,0,0,.18)_0_2px,transparent_2px_7px),linear-gradient(165deg,#2a170d,#0e0806)] p-5 transition hover:-translate-y-0.5 hover:border-[#c8873a]/60"
            >
              <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-6 h-16 w-full" viewBox="0 0 400 64" preserveAspectRatio="none">
                <g stroke="#c4a46c" strokeOpacity="0.14">
                  {[8, 20, 32, 44, 56].map((y) => (
                    <line key={y} x1="0" x2="400" y1={y} y2={y} />
                  ))}
                </g>
              </svg>
              <span className="relative flex items-start justify-between">
                <span className="c-title text-4xl italic text-[#ece0cc] md:text-5xl">
                  cello<span className="not-italic text-[#c8873a]">.</span>
                </span>
              </span>
              <span className="relative mt-4 space-y-1.5 md:mt-6 md:space-y-2">
                <span className="block truncate font-garamond text-base italic text-[#ece0cc]/90 md:text-lg">{celloNext ? celloNext.title : "all 120 heard"}</span>
                <span className="flex items-center justify-between gap-2 font-mono text-[10px] md:text-[11px] text-[#ece0cc]/50">
                  <span>
                    {heardSet.size}/120 lectures · {celloCards} cards today
                  </span>
                  <span className="hidden transition md:inline group-hover:text-[#ece0cc]">enter →</span>
                </span>
              </span>
            </Link>

            {/* Money — "autumn ride" (his pick, 3 Dec): bottle green, rust leaves, wicker, cream — live */}
            <Link
              href="/money"
              className="group relative flex min-h-40 flex-col justify-between overflow-hidden rounded-2xl md:min-h-52 border border-[#d9773d]/30 transition hover:-translate-y-0.5 hover:border-[#d9773d]/60 bg-[radial-gradient(14px_9px_at_82%_22%,rgba(217,119,61,.55),transparent),radial-gradient(10px_7px_at_70%_34%,rgba(194,88,42,.5),transparent),radial-gradient(12px_8px_at_90%_44%,rgba(224,138,75,.45),transparent),radial-gradient(9px_6px_at_76%_12%,rgba(182,119,63,.5),transparent),radial-gradient(60%_80%_at_100%_0%,rgba(217,119,61,.16),transparent),linear-gradient(160deg,#1d3a33,#0f201c)] p-3.5 md:p-5"
            >
              <span className="flex items-start justify-between">
                <span className="display text-4xl text-cream md:text-5xl">
                  money<span className="text-rust">.</span>
                </span>
              </span>
              <span className="mt-4 space-y-1.5 md:mt-6 md:space-y-2">
                <span className="block font-mono text-xs tabular-nums text-cream md:text-sm">
                  {wk.left >= 0 ? (
                    <>
                      {jd(wk.left)} <span className="text-leaf">/ {jd(weekly)} JD</span> <span className="text-cream/50">left this week</span>
                    </>
                  ) : (
                    <>
                      {jd(-wk.left)} JD <span className="text-leaf">over</span> <span className="text-cream/50">this week</span>
                    </>
                  )}
                </span>
                <span className="flex items-center justify-between gap-2 font-mono text-[10px] md:text-[11px] text-cream/50">
                  <span>payday {money.cycle.daysLeft === 0 ? "today" : `in ${money.cycle.daysLeft} days`}</span>
                  <span className="hidden transition md:inline group-hover:text-cream">enter →</span>
                </span>
              </span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
