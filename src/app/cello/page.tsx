import Link from "next/link";
import { MarkHeard } from "@/components/CelloForms";
import { CelloHero } from "@/components/CelloHero";
import { getCello } from "@/lib/celloData";
import { ALL_LECTURES, cardPool, COURSES, eraProgress, lecture, nextUp, PATH, session, weekDots } from "@/lib/cello/path";
import { CELLO_THREAD, piece } from "@/lib/cello/pieces";
import { courseSearch, courseShort, lectureNo } from "@/lib/cello/ui";
import { ERAS } from "@/lib/cello/world";
import { DOW, dow } from "@/lib/dates";

export default async function CelloPath() {
  const d = await getCello();
  const heard = new Set([...d.heard.values()].filter((h) => h.heard_on).map((h) => h.lecture_id));
  const next = nextUp(heard);
  const { due, fresh } = session(cardPool(heard, d.mine), d.cards, d.today, d.newToday);
  const quizzes = PATH.filter((id) => heard.has(id) && d.heard.get(id)?.quiz_best == null);
  const dots = weekDots(d.active, d.today);
  const eras = eraProgress(heard);
  const stamped = new Set(d.stamps.map((s) => s.piece_id));
  const total = ALL_LECTURES.length;

  return (
    <>
      <CelloHero heard={heard.size} total={total} />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {/* next up */}
        <section className="c-card p-5 md:p-7">
          {next ? (
            <>
              <p className="c-label">
                next on the path · {lectureNo(next.id)} of {total}
              </p>
              <p className="mt-1 text-[13px] text-bone/50">
                {courseShort(next.course)} · lecture {next.n}
              </p>
              <h2 className="c-title mt-2 text-4xl text-bone md:text-5xl">{next.title}</h2>
              {d.heard.get(next.id)?.pre_on ? (
                <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-bone/75">{next.gist}</p>
              ) : (
                <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-bone/65">
                  Guess first: a few questions before you listen. Wrong guesses help — the answers stick when the lecture reaches them.
                </p>
              )}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Link href={`/cello/l/${next.id}`} className="c-btn">
                  {d.heard.get(next.id)?.pre_on ? "open the lecture" : "guess first"}
                </Link>
                <a href={courseSearch(next.course)} target="_blank" rel="noreferrer" className="c-ghost">
                  find it on Spotify ↗
                </a>
                <MarkHeard id={next.id} heard={false} />
              </div>
            </>
          ) : (
            <>
              <p className="c-label">the path</p>
              <h2 className="c-title mt-2 text-5xl italic">All 120 heard.</h2>
              <p className="mt-2 text-bone/70">Keep the cards turning — that&apos;s how it stays.</p>
            </>
          )}
        </section>

        {/* today */}
        <section className="c-card flex flex-col gap-4 p-5 md:p-7">
          <p className="c-label">today</p>
          <Link href="/cello/cards" className="group flex items-baseline justify-between gap-3">
            <span>
              <span className="c-title text-5xl tabular-nums text-bone">{due.length + fresh.length}</span>
              <span className="ml-2 text-sm text-bone/60">cards</span>
            </span>
            <span className="text-[12px] text-bone/50 group-hover:text-amber">
              {due.length} due · {fresh.length} new →
            </span>
          </Link>
          {quizzes.length > 0 && (
            <div>
              <p className="text-[13px] text-bone/60">Quizzes waiting</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {quizzes.slice(0, 6).map((id) => (
                  <Link key={id} href={`/cello/l/${id}#quiz`} className="rounded-full border border-brass/25 px-2.5 py-1 text-[12px] text-bone/80 hover:border-amber">
                    {lecture(id)!.title}
                  </Link>
                ))}
                {quizzes.length > 6 && <span className="self-center text-[12px] text-bone/45">+{quizzes.length - 6}</span>}
              </div>
            </div>
          )}
          <div className="mt-auto">
            <p className="text-[12px] text-bone/50">this week — no streak, just a rhythm</p>
            <div className="mt-2 flex gap-2">
              {dots.map((x) => (
                <span key={x.date} className="flex flex-col items-center gap-1">
                  <span className={`size-3.5 rounded-full ${x.on ? "bg-amber shadow-[0_0_10px_rgb(200_135_58/0.6)]" : "border border-brass/25"}`} />
                  <span className="text-[10px] text-bone/40">{DOW[dow(x.date)][0]}</span>
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* courses */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {COURSES.map((c) => {
          const done = c.lectures.filter((l) => heard.has(l.id)).length;
          return (
            <a key={c.id} href={courseSearch(c.id)} target="_blank" rel="noreferrer" className="c-card p-4 transition hover:border-brass/40">
              <p className="text-[12px] text-bone/55">{c.short}</p>
              <p className="c-title mt-1 text-2xl tabular-nums">
                {done}
                <span className="text-bone/35">/{c.lectures.length}</span>
              </p>
              <div className="c-track mt-2 h-1 overflow-hidden rounded-full">
                <div className="c-fill h-full" style={{ width: `${(done / c.lectures.length) * 100}%` }} />
              </div>
            </a>
          );
        })}
      </section>

      {/* the map, era by era */}
      <section className="c-card p-5 md:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="c-title text-3xl italic">the map.</h2>
          <p className="text-[12px] text-bone/50">
            <span className="mr-3">
              <span className="mr-1 inline-block size-2 rounded-full bg-amber" />
              heard
            </span>
            <span className="mr-3">
              <span className="mr-1 inline-block size-2 rounded-full bg-amber ring-2 ring-bone/70" />
              quizzed
            </span>
            <span>
              <span className="mr-1 inline-block size-2 rounded-full border border-brass/40" />
              ahead
            </span>
          </p>
        </div>
        <div className="mt-5 space-y-5">
          {ERAS.map((era) => {
            const ids = PATH.filter((id) => lecture(id)!.era === era.id);
            const p = eras.find((e) => e.era === era.id)!;
            if (!ids.length) return null;
            return (
              <div key={era.id} className="grid gap-2 md:grid-cols-[200px_1fr] md:gap-6">
                <div>
                  <p className="c-title text-xl text-bone">{era.name}</p>
                  <p className="text-[12px] text-bone/45">
                    {era.span} · {p.done}/{p.total}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ids.map((id) => {
                    const l = lecture(id)!;
                    const h = heard.has(id);
                    const q = d.heard.get(id)?.quiz_best != null;
                    const isNext = next?.id === id;
                    return (
                      <Link
                        key={id}
                        href={`/cello/l/${id}`}
                        title={`${courseShort(l.course)} ${l.n} · ${l.title}`}
                        className={`grid size-7 place-items-center rounded-full text-[10px] font-semibold transition hover:scale-110 ${
                          h ? `bg-amber text-char ${q ? "ring-2 ring-bone/70" : ""}` : isNext ? "animate-pulse border-2 border-amber text-amber" : "border border-brass/25 text-bone/40"
                        }`}
                      >
                        {l.course === "fund" ? "F" : l.course === "listen" ? "L" : l.course === "orch" ? "O" : "P"}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-[12px] text-bone/45">F fundamentals · L how to listen · O orchestral · P piano. The orchestral and piano lectures sit where How to Listen reaches their era.</p>
      </section>

      {/* the cello thread */}
      <section className="c-card p-5 md:p-7">
        <h2 className="c-title text-3xl italic">the cello thread.</h2>
        <p className="mt-1 text-sm text-bone/60">Your instrument through the eras — hear them now, play them later. Stamped ones are lit.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          {Object.entries(CELLO_THREAD).map(([era, ids]) => (
            <div key={era}>
              <p className="c-label">{ERAS.find((e) => e.id === era)?.name}</p>
              <ul className="mt-2 space-y-1.5">
                {ids.map((pid) => {
                  const p = piece(pid)!;
                  return (
                    <li key={pid} className={`text-[13px] ${stamped.has(pid) ? "text-amber" : "text-bone/75"}`}>
                      {stamped.has(pid) ? "◆ " : "◇ "}
                      {p.title} <span className="text-bone/45">— {p.by.split(" ").slice(-1)[0]}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
