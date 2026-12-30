import { CelloHead } from "@/components/CelloHead";
import { StoryRecorder } from "@/components/CelloRecord";
import { getCello } from "@/lib/celloData";
import { unlocked } from "@/lib/cello/path";
import { firstLectureWith } from "@/lib/cello/ui";
import { COMPOSERS, composer, ERAS, STORIES, TERMS } from "@/lib/cello/world";

export default async function CelloStories() {
  const d = await getCello();
  const heard = new Set(
    [...d.heard.values()].filter((h) => h.heard_on).map((h) => h.lecture_id),
  );
  const u = unlocked(heard);
  const open = STORIES.filter((s) => u.stories.has(s.id));
  const locked = STORIES.length - open.length;
  const terms = TERMS.filter((t) => u.terms.has(t.id)).sort((a, b) =>
    a.term.localeCompare(b.term),
  );

  return (
    <>
      <CelloHead
        title={"Stories"}
        lede={
          <>
            {open.length} {open.length === 1 ? "story" : "stories"} open, {locked} still ahead.{" "}
            <b>Tell each one out loud</b> in under a minute, as if to a friend
            at dinner.
          </>
        }
        ms="chant"
        tilt={2}
      />
      <div className="c-sec tight relative z-[2] space-y-4">
        <section className="c-card p-5 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="c-title text-3xl italic">stories to tell.</h2>
            <span className="text-[12px] text-bone/50">
              {open.length} open · {locked} still ahead on the path
            </span>
          </div>
          <p className="mt-1 text-sm text-bone/60">
            Read it, then tell it out loud in under a minute, as if to a friend
            at dinner. Listen back in a week — it gets better.
          </p>
          {open.length === 0 ? (
            <p className="mt-4 text-sm text-bone/55">
              The first story opens with the lectures.
            </p>
          ) : (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {open.map((s) => (
                <article
                  key={s.id}
                  id={s.id}
                  className="scroll-mt-6 rounded-xl border border-brass/15 bg-black/20 p-4"
                >
                  <p className="c-title text-2xl">{s.title}</p>
                  {s.composer && composer(s.composer) && (
                    <p className="text-[12px] text-bone/50">
                      {composer(s.composer)!.name}
                    </p>
                  )}
                  <p className="mt-2 text-[14px] leading-relaxed text-bone/80">
                    {s.text}
                  </p>
                  <div className="mt-3 border-t border-brass/10 pt-3">
                    <StoryRecorder
                      storyId={s.id}
                      prompt={s.tell}
                      tellings={d.tellings.filter((t) => t.story_id === s.id)}
                      demo={d.demo}
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section id="composers" className="c-card scroll-mt-6 p-5 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="c-title text-3xl italic">the people.</h2>
            <span className="text-[12px] text-bone/50">
              {u.composers.size} of {COMPOSERS.length} met
            </span>
          </div>
          <div className="mt-5 space-y-6">
            {ERAS.map((era) => {
              const cs = COMPOSERS.filter((c) => c.era === era.id);
              if (!cs.length) return null;
              return (
                <div key={era.id}>
                  <p className="c-label">
                    {era.name} · {era.span}
                  </p>
                  <div className="mt-2 grid grid-cols-1 items-start gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {cs.map((c) => {
                      const met = u.composers.has(c.id);
                      if (!met) {
                        const l = firstLectureWith("composers", c.id);
                        return (
                          <div
                            key={c.id}
                            className="rounded-xl border border-brass/10 p-3 opacity-45"
                          >
                            <p className="c-title text-lg">{c.name}</p>
                            <p className="text-[11px] text-bone/50">
                              {l
                                ? `meet in “${l.title}”`
                                : "on the cello thread"}
                            </p>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl border border-brass/20 bg-black/20 p-3"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="c-title text-lg">{c.name}</p>
                            <p className="shrink-0 text-[11px] text-bone/45">
                              {c.years}
                            </p>
                          </div>
                          <p className="text-[11px] text-bone/45">{c.from}</p>
                          <p className="mt-1.5 text-[13px] text-bone/80">
                            {c.known}
                          </p>
                          <p className="mt-1.5 text-[12px] italic text-bone/55">
                            {c.works.join(" · ")}
                          </p>
                          {!!c.influences?.length && (
                            <p className="mt-1 text-[11px] text-bone/45">
                              shaped by{" "}
                              {c.influences
                                .map((x) => composer(x)?.name ?? x)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section id="glossary" className="c-card scroll-mt-6 p-5 md:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="c-title text-3xl italic">the words.</h2>
            <span className="text-[12px] text-bone/50">
              {terms.length} of {TERMS.length} — grows with each lecture
            </span>
          </div>
          {terms.length === 0 ? (
            <p className="mt-3 text-sm text-bone/55">
              Empty until the first lecture.
            </p>
          ) : (
            <dl className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
              {terms.map((t) => (
                <div key={t.id}>
                  <dt className="c-title text-lg text-amber">{t.term}</dt>
                  <dd className="text-[13px] leading-relaxed text-bone/75">
                    {t.means}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>
    </>
  );
}
