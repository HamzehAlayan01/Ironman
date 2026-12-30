import { CelloHead } from "@/components/CelloHead";
import { EarTrainer } from "@/components/CelloPlay";
import { getCello } from "@/lib/celloData";

export default async function CelloEar() {
  const d = await getCello();
  const rounds = d.ear.filter((e) => e.drill !== "name");
  return (
    <>
      <CelloHead
        title={
          <>
            The <em>ear</em>
          </>
        }
        lede={
          <>
            Intervals, chords, cadences, major and minor — ten questions a
            round. <b>Headphones help.</b>
          </>
        }
        ms="largo"
        tilt={-2}
      />
      <div className="c-sec tight relative z-[2] space-y-4">
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <section className="c-card p-5 md:p-7">
            <h2 className="c-title text-3xl italic">the ear.</h2>
            <p className="mt-1 text-sm text-bone/60">
              Ten questions a round. Headphones help. When a level reaches 90%,
              move up.
            </p>
            <div className="mt-5">
              <EarTrainer recent={d.ear} />
            </div>
          </section>
          <section className="c-card p-5 md:p-7">
            <p className="c-label">why bother</p>
            <ul className="mt-3 space-y-2 text-[14px] leading-relaxed text-bone/75">
              <li>
                Intervals are how you tune the cello (fifths) and how you find a
                note before you play it.
              </li>
              <li>
                Cadences are where the music breathes — hear them and the form
                maps get easy.
              </li>
              <li>
                Major vs minor is the first thing Greenberg asks you to hear;
                chords come right after.
              </li>
            </ul>
            {rounds.length > 0 && (
              <>
                <p className="c-label mt-6">last rounds</p>
                <ul className="mt-2 space-y-1 text-[13px]">
                  {rounds.slice(0, 8).map((r, i) => (
                    <li key={i} className="flex justify-between text-bone/70">
                      <span>
                        {r.drill} · level {r.level}
                      </span>
                      <span className="tabular-nums">
                        {r.right}/{r.total}{" "}
                        <span className="text-bone/40">
                          {r.on_date.slice(5)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
