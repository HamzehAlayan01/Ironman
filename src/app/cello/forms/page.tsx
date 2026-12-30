import { CelloHead } from "@/components/CelloHead";
import { FormMapper } from "@/components/CelloPlay";
import { getCello } from "@/lib/celloData";
import { piece } from "@/lib/cello/pieces";
import { FORMS } from "@/lib/cello/world";

export default async function CelloForms() {
  const d = await getCello();
  const forms = FORMS.map((f) => ({
    ...f,
    pieces: f.pieces.flatMap((pid) => {
      const p = piece(pid);
      return p
        ? [{ id: pid, label: `${p.by.split(" ").slice(-1)[0]} — ${p.title}` }]
        : [];
    }),
  }));
  return (
    <>
      <CelloHead
        title={"Forms"}
        lede={
          <>
            Pick a form, put the piece on, and{" "}
            <b>tap when a new section starts.</b> Getting lost is where the
            listening happens.
          </>
        }
        ms="chant"
        tilt={1.5}
      />
      <div className="c-sec tight relative z-[2] space-y-4">
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <section className="c-card p-5 md:p-7">
            <h2 className="c-title text-3xl italic">map it live.</h2>
            <p className="mt-1 text-sm text-bone/60">
              Pick a form, put the piece on, and tap each time a new section
              starts. Getting lost is fine — that&apos;s where the listening
              happens.
            </p>
            <div className="mt-5">
              <FormMapper forms={forms} saved={d.maps} />
            </div>
          </section>
          <section className="c-card space-y-4 p-5 md:p-7">
            <p className="c-label">the shapes, in one line each</p>
            {FORMS.map((f) => (
              <div key={f.id}>
                <p className="c-title text-xl">{f.name}</p>
                <p className="text-[13px] text-bone/65">{f.hint}</p>
                <p className="mt-0.5 font-mono text-[11px] text-bone/40">
                  {f.sections.join(" → ")}
                </p>
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
