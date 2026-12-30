import { CelloHead } from "@/components/CelloHead";
import { DeleteButton, MyCardForm } from "@/components/CelloForms";
import { Review } from "@/components/CelloStudy";
import { getCello } from "@/lib/celloData";
import { cardPool, lecture, session } from "@/lib/cello/path";
import { addDays } from "@/lib/dates";

export default async function CelloCards() {
  const d = await getCello();
  const heard = new Set(
    [...d.heard.values()].filter((h) => h.heard_on).map((h) => h.lecture_id),
  );
  const pool = cardPool(heard, d.mine);
  const { due, fresh, queue } = session(pool, d.cards, d.today, d.newToday);
  const sources: Record<string, string> = {};
  for (const c of queue)
    if (c.from && lecture(c.from)) sources[c.from] = lecture(c.from)!.title;

  const states = [...d.cards.values()];
  const learned = states.filter((s) => s.ivl >= 21).length;
  const tomorrow = states.filter((s) => s.due === addDays(d.today, 1)).length;
  const unseen = pool.filter((c) => !d.cards.has(c.id)).length;

  return (
    <>
      <CelloHead
        title={"Cards"}
        lede={
          <>
            {due.length + fresh.length} in today&apos;s deck. <b>Again</b> means
            tomorrow; <b>good</b> means it waits a little longer each time.
          </>
        }
        ms="ode"
        tilt={2}
      />
      <div className="c-sec tight relative z-[2] space-y-4">
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <section className="c-card p-5 md:p-7">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="c-title text-3xl italic">today&apos;s deck.</h2>
              <span className="text-[12px] text-bone/50">
                {due.length} due · {fresh.length} new
              </span>
            </div>
            <Review queue={queue} sources={sources} />
          </section>

          <div className="space-y-4">
            <section className="c-card grid grid-cols-3 gap-2 p-5 text-center">
              {[
                [pool.length, "in the deck"],
                [learned, "settled (3 wk+)"],
                [tomorrow, "due tomorrow"],
              ].map(([n, l]) => (
                <div key={String(l)}>
                  <p className="c-title text-3xl tabular-nums">{n}</p>
                  <p className="text-[11px] text-bone/50">{l}</p>
                </div>
              ))}
              <p className="col-span-3 mt-1 text-[12px] text-bone/45">
                {unseen} not met yet. Up to 15 new a day, so the reviews never
                pile up. Again = tomorrow; good = it waits longer each time.
              </p>
            </section>

            <section className="c-card p-5 md:p-7">
              <p className="c-label">a card of your own</p>
              <p className="mt-1 text-[12px] text-bone/50">
                Something a musician said, a story you read, a thing you want to
                know cold.
              </p>
              <div className="mt-3">
                <MyCardForm lectureId={null} />
              </div>
              {d.mine.length > 0 && (
                <ul className="mt-4 max-h-80 space-y-1.5 overflow-y-auto border-t border-brass/10 pt-3">
                  {d.mine.map((m) => (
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
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
