import { Hood } from "@/components/Hood";
import { PhotoGrid } from "@/components/PhotoGrid";
import { PhotoUploader } from "@/components/PhotoUploader";
import { Card, PageTitle } from "@/components/ui";
import { getApp } from "@/lib/load";
import { BOARDS, getPhotos } from "@/lib/photos";

export default async function VisionPage() {
  const [{ data }, photos] = await Promise.all([getApp(), getPhotos()]);
  const vision = photos.filter((p) => p.kind === "vision");

  return (
    <>
      <PageTitle title="vision" sub="the person at the end of the road · nobody sees this but you" />

      <Card>
        <PhotoUploader kind="vision" tags={BOARDS.map((b) => ({ id: b.id, label: b.label }))} date={data.today} withCaption demo={data.demo} />
        <p className="mt-2 font-mono text-[11px] text-mute">Save the Pinterest pictures that pull at you. Pick a board, add a few at once.</p>
      </Card>

      {BOARDS.map((b) => {
        const list = vision.filter((p) => p.board === b.id).reverse();
        return (
          <section key={b.id} className="space-y-3 pt-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="display text-4xl text-white md:text-5xl">
                {b.label}
                <span className="text-mute">.</span>
              </h2>
              <span className="font-mono text-[11px] text-mute">{b.hint}</span>
            </div>
            {list.length ? (
              <PhotoGrid photos={list} />
            ) : (
              <div className="flex items-end gap-3 rounded-md border border-dashed border-white/10 p-5">
                <Hood pose="stand" size={30} mood={b.id === "ironman" ? "low" : "ok"} />
                <p className="pb-2 font-mono text-xs text-mute">empty. what does {b.label} look like to you?</p>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
