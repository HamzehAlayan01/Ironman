import Link from "next/link";
import { Hood } from "@/components/Hood";
import { addDays, diffDays, dow, TZ } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { jd } from "@/lib/money";
import { getMoney } from "@/lib/moneyData";
import { getRead } from "@/lib/readData";
import { getCello } from "@/lib/celloData";
import { cardPool, nextUp, session } from "@/lib/cello/path";
import type { ReactNode } from "react";
import { KEY, planFor } from "@/lib/plan";
import { getY27 } from "@/lib/y27Data";
import { getLife } from "@/lib/lifeData";
import { getTodos } from "@/lib/todoData";
import { HomeTodos } from "@/components/HomeTodos";

export const dynamic = "force-dynamic";

/**
 * The umbrella: one home, a room per part of life. 42k is the first room; the rest are planned
 * (SECOND-BRAIN.md). Each room keeps its own look — the house is the dark fog.
 */
export default async function Home() {
  const [{ data, game }, money, read, cello, y27, life, todos] = await Promise.all([getApp(), getMoney(), getRead(), getCello(), getY27(), getLife(), getTodos()]);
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

  const last7 = [...Array(7)].map((_, i) => addDays(today, -i));
  const lifeWeek = new Set(life.entries.filter((e) => e.kind === "day" && last7.includes(e.date)).map((e) => e.date)).size;
  const lifeTold = life.entries.filter((e) => e.status === "told").length;
  const celloWeek = last7.filter((d) => cello.active.has(d)).length;
  const readWeek = read.rhythm.week.filter((d) => d.read).length;
  const car = money.goals.find((g) => g.priority) ?? money.goals[0] ?? null;
  const onPace = y27.count.ahead + y27.count.on;

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(120%_70%_at_50%_0%,#0d1116_0%,#020304_65%)]" />
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />

      <main className="k-pad relative z-10 w-full space-y-6 pb-16 pt-8 md:space-y-8 md:pt-12">
        {data.demo && <p className="font-mono text-[11px] text-fog">demo mode — sample data, nothing is saved</p>}
        <header className="flex items-end justify-between gap-4">
          <div>
            <h1 className="reveal display text-[3.6rem] text-white md:text-[7.5rem] md:leading-[0.85]">
              hamzeh<span className="text-mute">.</span>
            </h1>
            <p className="mt-3 font-mono text-xs tracking-wide text-mute md:text-sm">
              {when.toLowerCase()} · six rooms · {days} days to 42.2
            </p>
          </div>
          <Hood pose="stand" size={44} />
        </header>

        {[6, 0, 1].includes(dow(today)) && (
          <Link
            href="/saturday"
            className="h-rise group relative block overflow-hidden rounded-2xl border border-[#ffb36b]/40 bg-[radial-gradient(80%_120%_at_50%_-30%,rgba(255,179,107,.35),transparent_70%),linear-gradient(180deg,#1a1426,#0b0b14)] p-5 transition hover:border-[#ffb36b]/70"
            style={{ ["--i" as string]: 0 }}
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

        <HomeTodos
          week={todos.week}
          day={todos.day}
          weekLabel={`${short(todos.week.period)} → ${short(todos.week.end)} · day ${todos.week.dayOf} of 7`}
          dayLabel={when.toLowerCase()}
          demo={todos.demo}
          missing={todos.missing}
        />

        <section className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-12">
          {/* 42k — the road itself: dashes running toward you, two lamps, the runner skipping rope */}
          <Link href="/42k" className="h-card h-42k group col-span-2 lg:col-span-8" style={{ ["--i" as string]: 1 }}>
            <span aria-hidden className="h-road">
              <span className="h-lane" />
            </span>
            <span aria-hidden className="h-lamp" style={{ left: "30%" }} />
            <span aria-hidden className="h-lamp" style={{ left: "68%", animationDelay: "1.7s" }} />
            <span aria-hidden className="absolute right-6 top-14 z-[2] hidden md:block">
              <Hood pose="rope" size={40} />
            </span>
            <Top name={<span className="display text-6xl text-white md:text-8xl">42k<span className="text-mute">.</span></span>} brief="the cut, the lifts, the road to 42.2" />
            <Today>
              <span className="text-white">{todayBits.length ? todayBits.join(" · ") : "rest — walk and stretch"}</span>
              <span className="text-mute"> · {r ? `${r.score}/7 logged` : "nothing logged yet"}</span>
            </Today>
            <Stats
              cells={[
                [`${days}`, "days to 42.2"],
                [`${game.streak}`, "day streak"],
                [game.weight.latestAvg != null ? `${game.weight.latestAvg}` : "—", "kg, 7-day avg"],
                [`${game.level.level}`, game.level.name.toLowerCase()],
              ]}
            />
          </Link>

          {/* 2027 — stars twinkle, the rings turn, a shooting star now and then */}
          <Link href="/2027" className="h-card h-y27 group col-span-2 lg:col-span-4" style={{ ["--i" as string]: 2 }}>
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
              {[[40, 30], [92, 64], [150, 22], [210, 48], [268, 18], [330, 58], [372, 30], [120, 110], [300, 120], [60, 150], [250, 160], [360, 170], [180, 90], [20, 210], [390, 240]].map(([x, y], i) => (
                <circle key={i} className="h-star" style={{ animationDelay: `${(i * 0.7) % 5}s` }} cx={x} cy={y} r={i % 4 ? 0.9 : 1.6} fill={i % 5 ? "#f1e9d6" : "#d8b46a"} />
              ))}
              <g className="h-rings">
                <circle cx="330" cy="-30" r="140" fill="none" stroke="#d8b46a" strokeOpacity="0.14" strokeDasharray="2 6" />
                <circle cx="330" cy="-30" r="190" fill="none" stroke="#d8b46a" strokeOpacity="0.08" />
              </g>
            </svg>
            <span aria-hidden className="h-shoot" />
            <Top name={<span className="y-title text-5xl text-[#f1e9d6] md:text-6xl">2027<span className="text-[#d8b46a]">.</span></span>} brief="the year, written as a star chart" />
            <Today>
              <span className="font-instrument text-[15px] italic text-[#f1e9d6]/90 md:text-lg">
                {y27Next ? `next: ${y27Next.title}` : y27.goals.length ? `${y27.active.length} goals in the sky` : "an empty sky — load your list"}
              </span>
            </Today>
            <Stats
              cells={[
                [y27.year.phase === "in" ? `${y27.year.day}` : y27.year.phase === "before" ? `${y27.year.left}` : "365", y27.year.phase === "before" ? "days to go" : "day of 365"],
                [`${y27.active.length}`, "goals"],
                [`${y27.count.milestones}/${y27.count.milestonesAll}`, "milestones"],
                [`${onPace}`, "on pace"],
              ]}
            />
          </Link>

          {/* Read — paper; the spines breathe in a slow wave, the finished ones in cloth colours */}
          <Link href="/read" className="h-card h-read paper group col-span-1 lg:col-span-5" style={{ ["--i" as string]: 3 }}>
            <span aria-hidden className="pointer-events-none absolute right-6 top-[16%] hidden h-[36%] items-end gap-[3px] border-b border-[#191612]/25 md:flex">
              {[...Array(11)].map((_, i) => {
                const lit = i < Math.round(((read.list.progress.done || 0) / 36) * 11);
                const c = ["#1F4A36", "#5E1E17", "#1C2741", "#A87A2A", "#3E4A4C", "#8A3A1B", "#21494D", "#3F2433", "#5A5A2C", "#1F4A36", "#5E1E17"][i];
                return <span key={i} className="h-spine block rounded-t-[1px]" style={{ animationDelay: `${i * 0.18}s`, width: 7 + ((i * 5) % 6), height: `${58 + ((i * 37) % 40)}%`, background: lit ? c : "#d6cdbb", boxShadow: "inset -1px 0 0 rgba(0,0,0,.18)" }} />;
              })}
            </span>
            <Top name={<span className="display text-4xl text-[#191612] md:text-6xl">read<span className="text-[#1f4a36]">.</span></span>} brief="three books a month, 36 this year" tone="ink" />
            <Today tone="ink">
              <span className="font-serif text-[15px] italic text-[#191612] md:text-lg">
                {book ? (book.today.readingDay && book.today.pages > 0 ? `${book.today.pages} pages of ${book.book.title}` : `${book.book.title} — today's pages are read`) : "the desk is empty"}
              </span>
            </Today>
            <Stats
              tone="ink"
              cells={[
                [read.list.has ? `${read.list.progress.done}/${read.list.progress.total}` : `${read.rhythm.booksYear}`, read.list.has ? "on the list" : "books this year", "list"],
                [`${readWeek}/7`, "reading days", "days"],
                [`${read.rhythm.pagesMonth}`, "pages this month"],
                [read.rhythm.chapter.roman, "chapter"],
              ]}
            />
          </Link>

          {/* Cello — oxblood; a staff draws itself in, a candle moves across the velvet */}
          <Link href="/cello" className="h-card h-cello group col-span-1 lg:col-span-7" style={{ ["--i" as string]: 4 }}>
            <span aria-hidden className="h-candle" />
            <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-[38%] h-20 w-full" viewBox="0 0 400 64" preserveAspectRatio="none">
              <g stroke="#f3eada" strokeOpacity="0.16" fill="none">
                {[8, 20, 32, 44, 56].map((y, i) => (
                  <path key={y} className="h-staff" style={{ animationDelay: `${0.3 + i * 0.12}s` }} pathLength={1} d={`M0 ${y} Q200 ${y + (i % 2 ? 1.5 : -1.5)} 400 ${y}`} />
                ))}
              </g>
            </svg>
            <Top name={<span className="c-title text-4xl text-[#f3eada] md:text-6xl">Violon<em>cel</em>lo<span className="text-[#c9a35b]">.</span></span>} brief="four centuries of music, a lecture at a time" tone="bone" />
            <Today tone="bone">
              <span className="font-garamond text-[15px] italic text-[#f3eada]/90 md:text-lg">{celloNext ? `next: ${celloNext.title}` : "all 120 lectures heard"}</span>
            </Today>
            <Stats
              tone="bone"
              cells={[
                [`${heardSet.size}/120`, "lectures heard", "heard"],
                [`${celloCards}`, "cards today", "cards"],
                [`${cello.stamps.length}`, "passport stamps"],
                [`${celloWeek}/7`, "days this week"],
              ]}
            />
          </Link>

          {/* Life — the lamp flickers, the caret waits at the end of today's line */}
          <Link href="/life" className="h-card h-life group col-span-1 lg:col-span-7" style={{ ["--i" as string]: 5 }}>
            <span aria-hidden className="h-lampglow" />
            <Top name={<span className="font-literata text-4xl font-semibold tracking-tight text-[#f4eddf] md:text-6xl">life<span className="text-[#a8382a]">.</span></span>} brief="a moment a day, stories worth telling" tone="cream" />
            <span className="sheet relative z-[1] mt-4 block max-w-xl rotate-[-0.6deg] px-3 py-2 font-literata text-[13px] leading-snug !text-[#2a231c] transition group-hover:rotate-0 md:text-[15px]">
              <span className="line-clamp-2">
                {life.missing
                  ? "run the life SQL to open the room"
                  : lifeToday
                    ? (lifeToday.title ?? (lifeToday.body ?? "").slice(0, 110))
                    : lifeLast
                      ? "today's page is still blank. one sentence is enough"
                      : "one moment a day. a sentence is enough"}
                <span className="h-caret" aria-hidden />
              </span>
            </span>
            <Stats
              tone="cream"
              cells={[
                [`${life.entries.length}`, "moments kept", "moments"],
                [`${lifeWeek}/7`, "days this week", "week"],
                [`${lifeSeeds}`, "story seeds"],
                [`${lifeTold}`, "told out loud"],
              ]}
            />
          </Link>

          {/* Money — autumn; leaves drift down across the green */}
          <Link href="/money" className="h-card h-money group col-span-1 lg:col-span-5" style={{ ["--i" as string]: 6 }}>
            {[12, 30, 52, 70, 86].map((x, i) => (
              <span key={x} aria-hidden className="h-leaf" style={{ left: `${x}%`, animationDelay: `${i * 1.9}s`, animationDuration: `${9 + (i % 3) * 2}s`, background: ["#d9773d", "#c2582a", "#e08a4b", "#b6773f", "#d9773d"][i] }} />
            ))}
            <Top name={<span className="display text-4xl text-cream md:text-6xl">money<span className="text-rust">.</span></span>} brief="the week, the jars, the car" tone="cream" />
            <Today tone="cream">
              <span className="font-mono text-xs tabular-nums text-cream md:text-sm">
                {wk.left >= 0 ? `${jd(wk.left)} / ${jd(weekly)} JD left this week` : `${jd(-wk.left)} JD over this week`}
              </span>
            </Today>
            <Stats
              tone="cream"
              cells={[
                [`${jd(Math.max(0, wk.left))}`, "JD left", "JD left"],
                [money.cycle.daysLeft === 0 ? "today" : `${money.cycle.daysLeft}`, money.cycle.daysLeft === 0 ? "payday" : "days to payday", "payday"],
                [car ? `${Math.round(car.progress * 100)}%` : "—", car ? car.name.toLowerCase() : "no jar yet"],
                [`${money.goals.length}`, "jars"],
              ]}
            />
          </Link>
        </section>
      </main>
    </div>
  );
}

type Tone = "fog" | "ink" | "bone" | "cream";
const TONE: Record<Tone, { muted: string; line: string }> = {
  fog: { muted: "text-white/45", line: "border-white/10" },
  ink: { muted: "text-[#191612]/55", line: "border-[#191612]/15" },
  bone: { muted: "text-[#f3eada]/50", line: "border-[#f3eada]/15" },
  cream: { muted: "text-cream/50", line: "border-cream/15" },
};

const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).toLowerCase();

function Top({ name, brief, tone = "fog" }: { name: ReactNode; brief: string; tone?: Tone }) {
  return (
    <span className="relative z-[1] mb-auto flex items-start justify-between gap-3">
      <span>
        {name}
        <span className={`mt-2 block font-mono text-[10.5px] tracking-wide md:text-[11.5px] ${TONE[tone].muted}`}>{brief}</span>
      </span>
      <span className={`hidden font-mono text-[11px] transition group-hover:translate-x-0.5 md:inline ${TONE[tone].muted}`}>enter →</span>
    </span>
  );
}

function Today({ children, tone = "fog" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className="relative z-[1] mt-5 block truncate font-mono text-xs md:text-sm">
      <span className={`mr-2 hidden text-[10px] uppercase tracking-[0.18em] md:inline ${TONE[tone].muted}`}>today</span>
      {children}
    </span>
  );
}

/** Four numbers along the bottom of a card (two on phones), split by hairlines. */
function Stats({ cells, tone = "fog" }: { cells: ([string, string] | [string, string, string])[]; tone?: Tone }) {
  return (
    <span className={`relative z-[1] mt-4 grid grid-cols-2 border-t md:grid-cols-4 ${TONE[tone].line}`}>
      {cells.map(([v, l, short], i) => (
        <span key={l + i} className={`block pt-3 ${["", "border-l pl-3", "hidden border-l pl-3 md:block", "hidden border-l pl-3 md:block"][i]} ${TONE[tone].line}`}>
          <span className="h-num block text-xl font-extrabold tabular-nums tracking-tight md:text-3xl">{v}</span>
          <span className={`mt-1 block truncate font-mono text-[9.5px] uppercase tracking-[0.14em] md:text-[10.5px] ${TONE[tone].muted}`}>
            {short ? (
              <>
                <span className="md:hidden">{short}</span>
                <span className="hidden md:inline">{l}</span>
              </>
            ) : (
              l
            )}
          </span>
        </span>
      ))}
    </span>
  );
}
