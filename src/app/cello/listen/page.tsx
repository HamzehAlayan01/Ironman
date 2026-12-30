import { CelloHead } from "@/components/CelloHead";
import { CompareForm, DeleteButton, StampForm } from "@/components/CelloForms";
import { NameThatPiece } from "@/components/CelloPlay";
import { getCello } from "@/lib/celloData";
import { PIECES } from "@/lib/cello/pieces";
import { metPieces, spotifySearch } from "@/lib/cello/ui";

export default async function CelloListen() {
  const d = await getCello();
  const heard = new Set(
    [...d.heard.values()].filter((h) => h.heard_on).map((h) => h.lecture_id),
  );
  const met = metPieces(heard);
  const all = PIECES.map((p) => ({ id: p.id, title: p.title, by: p.by }));
  const opts = [...met, ...all.filter((p) => !met.some((m) => m.id === p.id))];
  const byPiece = new Map(PIECES.map((p) => [p.id, p]));

  return (
    <>
      <CelloHead
        title={"Listen"}
        lede={
          <>
            Name the piece from a clip, and stamp the passport only for one{" "}
            <b>heard start to finish.</b> {d.stamps.length} stamped so far.
          </>
        }
        ms="largo"
        tilt={-1.8}
      />
      <div className="c-sec tight relative z-[2] space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="c-card p-5 md:p-7">
            <h2 className="c-title text-3xl italic">name that piece.</h2>
            <div className="mt-4">
              <NameThatPiece pool={met} />
            </div>
            {!d.spotify.linked && !d.demo && (
              <p className="mt-3 text-[12px] text-bone/45">
                Connect Spotify in Read → listen first (Premium plays the clips
                on your phone).
              </p>
            )}
          </section>

          <section className="c-card p-5 md:p-7">
            <h2 className="c-title text-3xl italic">stamp the passport.</h2>
            <p className="mt-1 text-sm text-bone/60">
              A piece heard all the way through, start to finish, with nothing
              else on. One line on what stayed.
            </p>
            <div className="mt-4">
              <StampForm pieces={opts} />
            </div>
          </section>
        </div>

        <section className="c-card p-5 md:p-7">
          <div className="flex items-baseline justify-between">
            <h2 className="c-title text-3xl italic">the passport.</h2>
            <span className="text-[12px] text-bone/50">
              {d.stamps.length} stamped
            </span>
          </div>
          {d.stamps.length === 0 ? (
            <p className="mt-3 text-sm text-bone/55">
              Empty for now — the first full piece goes here.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {d.stamps.map((s) => {
                const p = s.piece_id ? byPiece.get(s.piece_id) : null;
                return (
                  <div
                    key={s.id}
                    className="relative rounded-xl border border-dashed border-brass/30 bg-black/20 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="c-title text-xl leading-tight">
                          {s.title}
                        </p>
                        <p className="text-[12px] text-bone/55">{s.by}</p>
                      </div>
                      <span className="grid size-12 shrink-0 rotate-[-8deg] place-items-center rounded-full border-2 border-amber/60 text-center font-mono text-[9px] leading-tight text-amber/90">
                        {s.heard_on.slice(5).replace("-", ".")}
                        <br />
                        {s.heard_on.slice(2, 4)}
                      </span>
                    </div>
                    {s.recording && (
                      <p className="mt-2 text-[12px] text-bone/60">
                        {s.recording}
                      </p>
                    )}
                    {s.note && (
                      <p className="mt-1 text-[13px] italic text-bone/80">
                        &ldquo;{s.note}&rdquo;
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-amber">
                        {s.stars ? "★".repeat(s.stars) : ""}
                      </span>
                      <span className="flex items-center gap-2">
                        {p && (
                          <a
                            href={spotifySearch(p.q)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-bone/45 hover:text-amber"
                          >
                            play ↗
                          </a>
                        )}
                        <DeleteButton kind="stamp" id={s.id} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="c-card p-5 md:p-7">
            <h2 className="c-title text-3xl italic">same piece, two hands.</h2>
            <p className="mt-1 text-sm text-bone/60">
              Hear the same opening by two players back to back — Casals vs Ma
              vs Isserlis in the Bach suites is the classic start. Pick one and
              say why. This is the vocabulary musicians actually talk in.
            </p>
            <div className="mt-4">
              <CompareForm pieces={opts} />
            </div>
          </section>
          <section className="c-card p-5 md:p-7">
            <p className="c-label">your comparisons</p>
            {d.compares.length === 0 ? (
              <p className="mt-2 text-sm text-bone/55">None yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {d.compares.map((c) => (
                  <li
                    key={c.id}
                    className="border-b border-brass/10 pb-3 last:border-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14px] text-bone">{c.piece}</p>
                      <DeleteButton kind="compare" id={c.id} />
                    </div>
                    <p className="text-[12px] text-bone/55">
                      {[c.a, c.b, c.c].filter(Boolean).map((x, i) => (
                        <span
                          key={i}
                          className={x === c.pick ? "text-amber" : ""}
                        >
                          {i ? " vs " : ""}
                          {x}
                          {x === c.pick ? " ◆" : ""}
                        </span>
                      ))}
                    </p>
                    {c.why && (
                      <p className="mt-1 text-[13px] text-bone/75">{c.why}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
