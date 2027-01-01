import Link from "next/link";
import { MarkHeard } from "@/components/CelloForms";
import { CelloHead, CSec, roman } from "@/components/CelloHead";
import { Medallion } from "@/components/CelloMedallion";
import { Manuscript } from "@/components/Manuscript";
import { getBach, getCello } from "@/lib/celloData";
import { BachBar } from "@/components/BachBar";
import { bachStats } from "@/lib/cello/bach";
import { ALL_LECTURES, cardPool, COURSES, eraProgress, lecture, nextUp, PATH, session, unlocked, weekDots } from "@/lib/cello/path";
import { CELLO_THREAD, piece } from "@/lib/cello/pieces";
import { courseSearch, courseShort, lectureNo } from "@/lib/cello/ui";
import { COMPOSERS, composer, ERAS } from "@/lib/cello/world";
import { DOW, dow } from "@/lib/dates";

const ERA_NOTE: Record<string, string> = {
  basics: "Pitch, rhythm, harmony, texture — the grammar before the stories.",
  early: "Chant in stone churches; the first notes anyone wrote down.",
  renaissance: "Voices woven together; a cello's ancestors in the viol consort.",
  baroque: "The bass line becomes an engine — and the cello finds its voice.",
  classical: "Clarity, balance, the sonata; the cello leaves the basement.",
  romantic: "Big hearts, big halls; the cello sings the tenor's part.",
  modern: "Everything breaks and gets rebuilt — the cello included.",
};
const KIND: Record<string, string> = { lecture: "from a lecture", term: "a word", composer: "a composer", story: "a story", mine: "your own" };

export default async function CelloPath() {
  const [d, bach] = await Promise.all([getCello(), getBach()]);
  const heard = new Set([...d.heard.values()].filter((h) => h.heard_on).map((h) => h.lecture_id));
  const next = nextUp(heard);
  const pool = cardPool(heard, d.mine);
  const { due, fresh, queue } = session(pool, d.cards, d.today, d.newToday);
  const quizzes = PATH.filter((id) => heard.has(id) && d.heard.get(id)?.quiz_best == null);
  const dots = weekDots(d.active, d.today);
  const eras = eraProgress(heard);
  const stamped = new Set(d.stamps.map((s) => s.piece_id));
  const total = ALL_LECTURES.length;
  const guessed = next ? !!d.heard.get(next.id)?.pre_on : false;

  // composers: everyone met, then the next few the path will introduce
  const met = unlocked(heard).composers;
  const ahead: string[] = [];
  for (const id of PATH) {
    if (heard.has(id)) continue;
    for (const c of lecture(id)!.composers ?? []) if (!met.has(c) && !ahead.includes(c)) ahead.push(c);
    if (ahead.length >= 6) break;
  }
  const shown = [...COMPOSERS.filter((c) => met.has(c.id)).map((c) => c.id), ...ahead.slice(0, 6)];

  const prose = next
    ? guessed
      ? next.gist
      : "Guess first. A handful of questions before you listen — wrong guesses are welcome, because the answers land harder when the lecture reaches them. Then press play, and keep the questions in your ear while the music works on them."
    : "";
  const deck = queue.slice(0, 3);

  return (
    <>
      <CelloHead
        hero
        ms="bach"
        tilt={-1.5}
        lede={
          <>
            A study of the instrument through four centuries of music.{" "}
            <b>
              {heard.size} of {total}
            </b>{" "}
            lectures heard.{next ? <> Next: <em>{next.title}.</em></> : " The whole path is walked."}
          </>
        }
        title={
          <>
            Violon<em>cel</em>lo
          </>
        }
      />

      {/* one bar a day: Bach Suite No. 1 (1 Jan 2027) */}
      <BachBar s={bachStats(bach.rows, bach.today)} today={bach.today} missing={bach.missing} />

      {/* the folio: the next lecture */}
      {next ? (
        <CSec eyebrow={`Folio ${roman(lectureNo(next.id))} · ${courseShort(next.course)} · lecture ${next.n}`} title={next.title}>
          <div className="c-folio">
            <div className="c-rv">
              <div className="c-prose">
                <div className="c-drop" aria-hidden>
                  <svg viewBox="0 0 100 100" fill="none" stroke="#c9a35b" strokeWidth=".8">
                    <path d="M6 94 C20 70 10 50 30 40 S60 30 50 10" />
                    <path d="M94 6 C80 30 90 50 70 60 S40 70 50 90" />
                    <circle cx="30" cy="40" r="3" />
                    <circle cx="70" cy="60" r="3" />
                  </svg>
                  <span>{prose[0]}</span>
                </div>
                <p>{prose.slice(1)}</p>
              </div>
              <div className="c-meta">
                <div>
                  <p className="c-label">{guessed ? "Listen for" : "Before"}</p>
                  <p className="v">
                    {next.quiz.length} <em>questions</em>
                  </p>
                </div>
                <div>
                  <p className="c-label">To hear</p>
                  <p className="v">
                    {next.listen.length} <em>{next.listen.length === 1 ? "piece" : "pieces"}</em>
                  </p>
                </div>
                <div>
                  <p className="c-label">Unlocks</p>
                  <p className="v">
                    {next.cards.length} <em>cards</em>
                  </p>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <Link href={`/cello/l/${next.id}`} className="c-btn">
                  {guessed ? "Open the lecture" : "Guess first"}
                </Link>
                <a href={courseSearch(next.course)} target="_blank" rel="noreferrer" className="c-ghost">
                  Find it on Spotify ↗
                </a>
                <MarkHeard id={next.id} heard={false} />
              </div>
            </div>
            <aside className="c-margin c-rv">
              <p className="c-label not-italic">In the margin</p>
              {guessed ? (
                next.quiz.map((q) => (
                  <div key={q.q} className="q">
                    <b>LISTEN FOR</b>
                    {q.q}
                  </div>
                ))
              ) : (
                <>
                  {next.listen.slice(0, 4).map((pid) => {
                    const p = piece(pid);
                    return p ? (
                      <div key={pid} className="q">
                        <b>ON THE PROGRAMME</b>
                        {p.title} — {p.by}
                      </div>
                    ) : null;
                  })}
                  <div className="q">
                    <b>THEN</b>
                    The questions become what you listen for.
                  </div>
                </>
              )}
            </aside>
          </div>
        </CSec>
      ) : (
        <CSec eyebrow="The path" title={<>All 120, <em>heard.</em></>}>
          <p className="c-prose c-rv max-w-2xl">Keep the cards turning — that&apos;s how it stays.</p>
        </CSec>
      )}

      {/* today's deck */}
      <CSec eyebrow="Today" className="tight">
        <div className="c-deckrow">
          <Link href="/cello/cards" className="c-deck c-rv" aria-label="study today's cards">
            {(deck.length ? deck : [null, null, null]).map((c, i) => (
              <div key={c?.id ?? i} className="c-pc" style={{ ["--r" as string]: `${[-8, 3, -1][i]}deg`, ["--x" as string]: `${[-14, 12, 0][i]}px`, ["--y" as string]: `${[6, -4, 0][i]}px` }}>
                <span className="k">{c ? KIND[c.kind] : "the deck"}</span>
                <span className="t">{c ? (c.front.length > 70 ? c.front.slice(0, 68) + "…" : c.front) : "Hear a lecture to deal the first cards."}</span>
                <span className="n">{c ? "turn it over →" : ""}</span>
              </div>
            ))}
          </Link>
          <div className="c-rv">
            <p className="c-big">
              {due.length + fresh.length} <em>cards</em>
            </p>
            <p className="c-prose mt-4 max-w-md">
              {due.length} due again, {fresh.length} new. Five minutes keeps the names, the dates and the stories from fading.
            </p>
            {quizzes.length > 0 && (
              <div className="mt-6">
                <p className="c-label">Quizzes waiting</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {quizzes.slice(0, 6).map((id) => (
                    <Link key={id} href={`/cello/l/${id}#quiz`} className="c-ghost !py-1 !text-[12px]">
                      {lecture(id)!.title}
                    </Link>
                  ))}
                  {quizzes.length > 6 && <span className="self-center text-[12px] text-bone/45">+{quizzes.length - 6}</span>}
                </div>
              </div>
            )}
            <div className="mt-7 flex flex-wrap items-end gap-6">
              <Link href="/cello/cards" className="c-btn">
                Turn the cards
              </Link>
              <div>
                <p className="text-[11px] italic text-bone/45">this week — no streak, a rhythm</p>
                <div className="mt-2 flex gap-2">
                  {dots.map((x) => (
                    <span key={x.date} className="flex flex-col items-center gap-1">
                      <span className={`size-3 rounded-full ${x.on ? "bg-gilt shadow-[0_0_10px_rgb(201_163_91/0.6)]" : "border border-gilt/35"}`} />
                      <span className="text-[9.5px] text-bone/40">{DOW[dow(x.date)][0]}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* the four courses */}
        <div className="mt-16 grid grid-cols-2 gap-px overflow-hidden border border-gilt/20 bg-gilt/20 md:grid-cols-4">
          {COURSES.map((c, i) => {
            const done = c.lectures.filter((l) => heard.has(l.id)).length;
            return (
              <a key={c.id} href={courseSearch(c.id)} target="_blank" rel="noreferrer" className="c-rv bg-char p-4 transition hover:bg-walnut md:p-5">
                <p className="c-serif text-3xl text-gilt">{roman(i + 1)}</p>
                <p className="mt-2 text-[13px] text-bone/65">{c.short}</p>
                <p className="c-serif mt-1 text-3xl tabular-nums">
                  {done}
                  <span className="text-bone/35">/{c.lectures.length}</span>
                </p>
                <div className="c-track mt-3 h-px">
                  <div className="c-fill h-px" style={{ width: `${(done / c.lectures.length) * 100}%` }} />
                </div>
              </a>
            );
          })}
        </div>
      </CSec>

      {/* the map: the eras as paintings */}
      <CSec
        eyebrow="The map"
        title={
          <>
            Seven rooms, <em>one gallery.</em>
          </>
        }
      >
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_minmax(0,460px)]">
          <p className="c-prose c-rv max-w-xl">
            Each frame is an era. A gilt dot is a lecture heard, a ringed one a quiz taken, the breathing one is next. Tap any dot to open it.
          </p>
          <Manuscript piece="chant" tilt={2.2} className="c-rv hidden lg:block" />
        </div>
        <div className="c-gallery">
          {ERAS.map((era, i) => {
            const ids = PATH.filter((id) => lecture(id)!.era === era.id);
            const p = eras.find((e) => e.era === era.id)!;
            if (!ids.length) return null;
            return (
              <div key={era.id} className={`c-frame ${p.done === 0 && !ids.includes(next?.id ?? "") ? "dim" : ""}`}>
                <div className="in">
                  <p className="rn">{roman(i + 1)}</p>
                  <p className="nm">{era.name}</p>
                  <p className="sp">
                    {era.span} · {p.done} of {p.total}
                  </p>
                  <p className="cm">{ERA_NOTE[era.id]}</p>
                  <div className="ds">
                    {ids.map((id) => {
                      const l = lecture(id)!;
                      const h = heard.has(id);
                      const q = d.heard.get(id)?.quiz_best != null;
                      return (
                        <Link
                          key={id}
                          href={`/cello/l/${id}`}
                          title={`${courseShort(l.course)} ${l.n} · ${l.title}`}
                          aria-label={l.title}
                          className={`${h ? "h" : ""} ${q ? "q" : ""} ${next?.id === id ? "n" : ""}`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CSec>

      {/* composers */}
      <CSec
        eyebrow={`Composers · ${met.size} of ${COMPOSERS.length} met`}
        title={
          <>
            The <em>company</em> you keep.
          </>
        }
      >
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_minmax(0,420px)]">
          <p className="c-prose c-rv max-w-xl">
            A laurel for everyone a lecture has introduced. The faint ones are next on the path. Their stories and cards are in{" "}
            <Link href="/cello/stories#composers" className="underline decoration-gilt/40 underline-offset-4 hover:text-gilt">
              stories
            </Link>
            .
          </p>
          <Manuscript piece="largo" tilt={-2.4} className="c-rv hidden lg:block" />
        </div>
        <div className="c-meds">
          {shown.map((id) => {
            const c = composer(id);
            return c ? <Medallion key={id} c={c} locked={!met.has(id)} /> : null;
          })}
        </div>
      </CSec>

      {/* the programme */}
      <CSec eyebrow="The cello thread" className="tight">
        <div className="c-prog c-rv">
          <p className="ttl">PROGRAMME</p>
          <p className="sub">your instrument through the eras — hear them now, play them later</p>
          {Object.entries(CELLO_THREAD).map(([era, ids]) => (
            <div key={era}>
              <p className="era">{ERAS.find((e) => e.id === era)?.name}</p>
              {ids.map((pid) => {
                const p = piece(pid)!;
                const s = stamped.has(pid);
                return (
                  <div key={pid} className="row">
                    <span className={`c-seal ${s ? "" : "no"}`} title={s ? "stamped" : "not yet"}>
                      {s ? p.by.split(" ").slice(-1)[0][0] : ""}
                    </span>
                    <span className="pc">{p.title}</span>
                    <span className="dots" />
                    <span className="cp">{p.by.split(" ").slice(-1)[0]}</span>
                  </div>
                );
              })}
            </div>
          ))}
          <p className="sub mt-10 text-[15px]!">
            A seal for every piece stamped in your passport ·{" "}
            <Link href="/cello/listen" className="underline decoration-[#8a3a1b]/40 underline-offset-4">
              listen
            </Link>
          </p>
        </div>
      </CSec>

      {/* closing */}
      <section className="c-ox c-close relative">
        <div className="grid items-end gap-12 lg:grid-cols-[1fr_minmax(0,520px)]">
          <h2 className="c-h2 c-rv">
            Know the music well enough to <em className="!text-bone">talk until morning.</em>
          </h2>
          <Manuscript piece="ode" tilt={1.6} frame className="c-rv" />
        </div>
        <div className="c-notes c-rv">
          <div>
            <p className="c-label !text-bone/70">I</p>
            <h3>Guess first.</h3>
            <p>Questions before the lecture, answers after. The wrong guesses are the ones that stick.</p>
          </div>
          <div>
            <p className="c-label !text-bone/70">II</p>
            <h3>Hear it whole.</h3>
            <p>A stamp in the passport only for a piece heard to the end, with one line about it.</p>
          </div>
          <div>
            <p className="c-label !text-bone/70">III</p>
            <h3>Tell it out loud.</h3>
            <p>Sixty seconds on a story, recorded. If you can tell it, you own it.</p>
          </div>
        </div>
      </section>
    </>
  );
}
