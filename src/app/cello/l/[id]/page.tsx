import Link from "next/link";
import { CelloHead } from "@/components/CelloHead";
import type { ManuscriptPiece } from "@/components/Manuscript";
import { notFound } from "next/navigation";
import {
  DeleteButton,
  MarkHeard,
  MyCardForm,
  NoteBox,
} from "@/components/CelloForms";
import { Quiz } from "@/components/CelloStudy";
import { getCello } from "@/lib/celloData";
import { lecture, PATH, quizFor } from "@/lib/cello/path";
import { piece } from "@/lib/cello/pieces";
import {
  courseSearch,
  courseShort,
  lectureNo,
  spotifySearch,
} from "@/lib/cello/ui";
import { composer, story, term } from "@/lib/cello/world";

export default async function LecturePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ skip?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const l = lecture(id);
  if (!l) notFound();
  const d = await getCello();
  const h = d.heard.get(id);
  const heard = !!h?.heard_on;
  const at = PATH.indexOf(id);
  const prev = at > 0 ? lecture(PATH[at - 1]) : null;
  const next = at < PATH.length - 1 ? lecture(PATH[at + 1]) : null;
  const mine = d.mine.filter((m) => m.lecture_id === id);
  const stamped = new Set(d.stamps.map((s) => s.piece_id));
  const questions = quizFor(l);
  // guess first: before the lecture is heard and before the pre-quiz, the page hides what would give the answers away
  const gate = !heard && !h?.pre_on && sp.skip !== "1";
  const ms: ManuscriptPiece =
    l.era === "early" || l.era === "renaissance"
      ? "chant"
      : l.era === "romantic" || l.era === "modern"
        ? "largo"
        : l.era === "classical"
          ? "ode"
          : "bach";
  const head = (
    <CelloHead
      fit={false}
      ms={ms}
      tilt={-1.6}
      title={l.title}
      lede={
        <>
          <Link
            href="/cello"
            className="underline decoration-bone/40 underline-offset-4 hover:decoration-bone"
          >
            ← the path
          </Link>
          <br />
          <span className="c-label !text-bone/75">
            {courseShort(l.course)} · lecture {l.n} · {lectureNo(id)} of{" "}
            {PATH.length} on the path
          </span>
        </>
      }
    />
  );
  const preScore =
    h?.pre_on && h.pre_total
      ? { right: h.pre_score ?? 0, total: h.pre_total }
      : null;

  if (gate)
    return (
      <>
        {head}
        <div className="c-sec tight relative z-[2] space-y-4">
          <p className="c-prose mx-auto max-w-2xl">
            Before you listen: {questions.length} quick guesses. You&apos;re not
            meant to know them yet — guessing first makes the answers stick when
            the lecture gets to them. No answers are shown; they&apos;re what
            you listen for.
          </p>
          <section className="c-card mx-auto w-full max-w-2xl p-5 md:p-7">
            <p className="c-label mb-4">before you listen</p>
            <Quiz
              lectureId={id}
              questions={questions}
              best={null}
              total={null}
              mode="pre"
            />
          </section>
          <p className="text-center text-[12px] text-bone/40">
            <Link
              href={`/cello/l/${id}?skip=1`}
              className="underline decoration-brass/30 hover:text-bone/70"
            >
              skip the guesses this time
            </Link>
          </p>
        </div>
      </>
    );

  return (
    <>
      {head}
      <div className="c-sec tight relative z-[2] space-y-4">
        <section className="c-card p-5 md:p-8">
          <p className="c-label">the point</p>
          <p className="c-prose mt-3 max-w-3xl">{l.gist}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <a
              href={courseSearch(l.course)}
              target="_blank"
              rel="noreferrer"
              className="c-btn"
            >
              listen on Spotify ↗
            </a>
            <MarkHeard
              id={id}
              heard={heard}
              label={`heard ${h?.heard_on ?? ""}${h?.source === "spotify" ? " (Spotify)" : ""} — undo`}
            />
          </div>
          <p className="mt-3 text-[12px] text-bone/45">
            How to take it in: play the lecture once without notes. Right after,
            write three takeaways below in your own words, then take the quiz.
            The cards come back over the next weeks on their own.
          </p>
        </section>

        {!heard && h?.pre_on && (
          <section className="c-card border-amber/25 p-5 md:p-7">
            <p className="c-label">listen for</p>
            <p className="mt-1 text-[12px] text-bone/50">
              Your guesses are in. The lecture answers these — catch them as
              they go by, then take the quiz after.
            </p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[15px] text-bone/85 marker:text-amber/70">
              {questions.map((q) => (
                <li key={q.q}>{q.q}</li>
              ))}
            </ol>
          </section>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="c-card p-5 md:p-7">
            <p className="c-label">the music in it</p>
            <ul className="mt-3 space-y-2">
              {l.listen.map((pid) => {
                const p = piece(pid);
                if (!p) return null;
                return (
                  <li
                    key={pid}
                    className="flex items-start justify-between gap-3"
                  >
                    <span className="text-[14px]">
                      <span
                        className={
                          stamped.has(pid) ? "text-amber" : "text-bone"
                        }
                      >
                        {p.title}
                      </span>
                      <span className="text-bone/50"> — {p.by}</span>
                      {p.cello && (
                        <span className="ml-2 rounded-full border border-amber/40 px-1.5 text-[10px] text-amber">
                          cello
                        </span>
                      )}
                    </span>
                    <a
                      href={spotifySearch(p.q)}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-[12px] text-bone/50 hover:text-amber"
                    >
                      play ↗
                    </a>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[12px] text-bone/45">
              Heard one in full?{" "}
              <Link
                href="/cello/listen"
                className="underline decoration-brass/40 hover:text-bone"
              >
                Stamp it in the passport
              </Link>
              .
            </p>

            {(l.terms?.length || l.composers?.length || l.stories?.length) && (
              <div className="mt-6 space-y-3">
                {!!l.composers?.length && (
                  <div>
                    <p className="c-label">people</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {l.composers.map(
                        (c) =>
                          composer(c) && (
                            <Chip
                              key={c}
                              href="/cello/stories#composers"
                              text={composer(c)!.name}
                            />
                          ),
                      )}
                    </div>
                  </div>
                )}
                {!!l.terms?.length && (
                  <div>
                    <p className="c-label">words</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {l.terms.map(
                        (t) =>
                          term(t) && (
                            <Chip
                              key={t}
                              href="/cello/stories#glossary"
                              text={term(t)!.term}
                              title={term(t)!.means}
                            />
                          ),
                      )}
                    </div>
                  </div>
                )}
                {!!l.stories?.length && (
                  <div>
                    <p className="c-label">stories to tell</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {l.stories.map(
                        (s) =>
                          story(s) && (
                            <Chip
                              key={s}
                              href={`/cello/stories#${s}`}
                              text={story(s)!.title}
                            />
                          ),
                      )}
                    </div>
                  </div>
                )}
                {!heard && (
                  <p className="text-[12px] text-bone/45">
                    These join your cards once the lecture is marked heard.
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="c-card space-y-5 p-5 md:p-7">
            <div>
              <p className="c-label">your three takeaways</p>
              <div className="mt-2">
                <NoteBox id={id} note={h?.note ?? null} />
              </div>
            </div>
            <div>
              <p className="c-label">turn one into a card</p>
              <div className="mt-2">
                <MyCardForm lectureId={id} />
              </div>
              {mine.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {mine.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-start justify-between gap-2 text-[13px]"
                    >
                      <span>
                        <span className="text-bone">{m.front}</span>
                        <span className="text-bone/50"> — {m.back}</span>
                      </span>
                      <DeleteButton kind="card" id={m.id} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section id="quiz" className="c-card scroll-mt-6 p-5 md:p-7">
            <p className="c-label mb-4">
              {heard
                ? "after you listen"
                : "after you listen — taking it marks the lecture heard"}
            </p>
            <Quiz
              lectureId={id}
              questions={questions}
              best={h?.quiz_best ?? null}
              total={h?.quiz_total ?? null}
              before={h?.pre_picks ?? null}
              preScore={preScore}
            />
          </section>
          <section className="c-card p-5 md:p-7">
            <p className="c-label">this lecture&apos;s cards</p>
            <ul className="mt-3 divide-y divide-brass/10">
              {l.cards.map(([f, b], i) => (
                <li key={i} className="py-2.5">
                  <details>
                    <summary className="cursor-pointer list-none text-[14px] text-bone marker:hidden">
                      {f}
                    </summary>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-bone/65">
                      {b}
                    </p>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <nav className="flex justify-between gap-3 text-[13px]">
          {prev ? (
            <Link
              href={`/cello/l/${prev.id}`}
              className="c-ghost max-w-[48%] truncate"
            >
              ← {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/cello/l/${next.id}`}
              className="c-ghost max-w-[48%] truncate"
            >
              {next.title} →
            </Link>
          )}
        </nav>
      </div>
    </>
  );
}

function Chip({
  href,
  text,
  title,
}: {
  href: string;
  text: string;
  title?: string;
}) {
  return (
    <Link
      href={href}
      title={title}
      className="rounded-full border border-brass/25 px-2.5 py-1 text-[12px] text-bone/80 transition hover:border-amber hover:text-bone"
    >
      {text}
    </Link>
  );
}
