import Link from "next/link";
import { ShopList } from "@/components/PrepBits";
import { Card, CardTitle, PageTitle, Pill } from "@/components/ui";
import { dow, fmtShort } from "@/lib/dates";
import { getApp } from "@/lib/load";
import { KEY, weekOf, weekStart } from "@/lib/plan";
import { BUTTER_CHICKEN, KOFTA, sauceFor, weekPrep } from "@/lib/prep";

export const metadata = { title: "meal prep · 42k" };

const kg = (g: number) => (g >= 1000 ? `${(g / 1000).toFixed(g % 1000 ? 2 : 0).replace(/0$/, "")} kg` : `${Math.round(g)} g`);

export default async function PrepPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const { w } = await searchParams;
  const { data } = await getApp();
  const today = data.today;
  // Friday is shopping day for tomorrow's prep: show next week by default
  const cur = Math.max(1, weekOf(today) + (dow(today) === 5 ? 1 : 0));
  const last = weekOf(KEY.race);
  const week = Math.min(last, Math.max(1, Number.isInteger(Number(w)) && w ? Number(w) : cur));
  const start = weekStart(week);
  const sauce = sauceFor(week);
  const { days, shop } = weekPrep(start, sauce, data.settings.reviews);
  const n = days.length;
  const sum = (id: string) => days.reduce((a, d) => a + d.meals.flatMap((m) => m.lines).filter((l) => l.food === id).reduce((x, l) => x + l.grams, 0), 0);
  const ramadan = days.some((d) => d.meals[0]?.name === "Iftar");
  const keto = days.some((d) => d.target.cap != null);

  return (
    <>
      <PageTitle
        title="meal prep"
        sub={`W${week} · ${fmtShort(start)} → ${fmtShort(days[n - 1].date)} · ${sauce} kofta week`}
        right={
          <span className="flex gap-1">
            {week > 1 && (
              <Link href={`/42k/prep?w=${week - 1}`} aria-label="Previous week" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/80 hover:bg-white/5">
                ‹
              </Link>
            )}
            {week < last && (
              <Link href={`/42k/prep?w=${week + 1}`} aria-label="Next week" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/80 hover:bg-white/5">
                ›
              </Link>
            )}
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:items-start">
        <div className="space-y-4">
          <Card>
            <CardTitle right={<Pill color={sauce === "tahini" ? "#e8c07a" : "#ef4565"}>{sauce}</Pill>}>the shop</CardTitle>
            <ShopList items={shop} week={start} />
          </Card>

          <Card>
            <CardTitle>cook · saturday</CardTitle>
            <div className="space-y-5 text-sm leading-relaxed text-white/85">
              <div>
                <div className="mb-1 font-bold text-white">butter chicken · {n} boxes</div>
                <p className="font-mono text-[12px] text-fog">
                  {kg(sum("chicken"))} chicken · {Math.round(sum("cream"))} ml cream · {Math.round(sum("paste") - (sauce === "tomato" ? KOFTA.tomatoPaste * n : 0))} g tomato paste
                </p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 marker:text-mute">
                  <li>Cube the chicken. Salt, paprika, garam masala or curry, garlic.</li>
                  <li>Brown it in batches in a spoon of butter — crowded pans steam instead of brown.</li>
                  <li>All back in, add the tomato paste, stir 1 minute.</li>
                  <li>Pour in the cream and a splash of water. Simmer 10 minutes. Split into {n} boxes ({BUTTER_CHICKEN.chicken} g raw each).</li>
                </ol>
              </div>
              <div>
                <div className="mb-1 font-bold text-white">kofta {sauce === "tahini" ? "bi tahini" : "bil banadoura"} · {n} boxes</div>
                <p className="font-mono text-[12px] text-fog">
                  {kg(sum("beef"))} beef · {Math.ceil(sum("onion") / 110)} onions · parsley ·{" "}
                  {sauce === "tahini" ? `${Math.round(sum("tahini"))} g tahini + lemon` : `${Math.ceil(sum("tomato") / 120)} tomatoes + ${KOFTA.tomatoPaste * n} g paste`}
                </p>
                <ol className="mt-2 list-decimal space-y-1 pl-5 marker:text-mute">
                  <li>Grate the onion and squeeze it dry. Mix with the beef, chopped parsley, salt, 7-spice.</li>
                  <li>Press into a tray (or fingers). Bake 15 minutes at 220°C.</li>
                  {sauce === "tahini" ? (
                    <li>Whisk tahini with lemon, water and salt until pourable. Pour over, back in 10 minutes.</li>
                  ) : (
                    <li>Lay tomato slices on top, pour the paste thinned with water and salt over, back in 15–20 minutes.</li>
                  )}
                  <li>Cut into {n} portions. Or let your mom&rsquo;s kofta cover it and skip this one.</li>
                </ol>
              </div>
              <p className="border-t border-white/[0.06] pt-3 font-mono text-[11px] text-mute">
                cooked meat keeps 3–4 days in the fridge · freeze the last 3 boxes, move them down Tuesday night
              </p>
            </div>
          </Card>
        </div>

        <div className="space-y-3">
          <p className="font-mono text-[11px] text-mute">
            {ramadan ? "iftar + suhoor + a shake between" : "two boxes + a shake"} · extras close the gap to protein and calories
            {keto ? " · carbs stay under the cap" : ""} · approximate — MacroFactor stays the exact count
          </p>
          {days.map((d) => {
            const off = d.totals.kcal - d.target.kcal;
            const isToday = d.date === today;
            return (
              <details key={d.date} open={isToday || (week !== weekOf(today) && d.date === start)} className={`group rounded-2xl border bg-panel/80 ${isToday ? "border-white/30" : "border-white/[0.06]"}`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
                  <span>
                    <span className="font-bold text-white">{d.dayName}</span> <span className="font-mono text-[11px] text-mute">{fmtShort(d.date)}</span>
                    <span className="block font-mono text-[11px] text-fog">{d.dayType}</span>
                  </span>
                  <span className="text-right font-mono text-[11px] tabular-nums text-fog">
                    <span className="text-white">{d.totals.kcal.toLocaleString()}</span> / {d.target.kcal.toLocaleString()} kcal
                    <span className="block">
                      P {Math.round(d.totals.protein)} · C {Math.round(d.totals.net)}
                      {d.target.cap != null ? `/${d.target.cap}` : ""} · F {Math.round(d.totals.fat)}
                    </span>
                  </span>
                </summary>
                <div className="space-y-3 border-t border-white/[0.06] px-4 pb-4 pt-3">
                  {d.meals.map((m) => (
                    <div key={m.name}>
                      <div className="label mb-1">{m.name}</div>
                      <ul className="space-y-0.5 text-sm">
                        {m.lines.map((l) => (
                          <li key={l.food + l.amount} className="flex justify-between gap-3">
                            <span className="text-white/85">
                              {l.name} <span className="font-mono text-[11px] text-mute">{l.amount}</span>
                            </span>
                            <span className="shrink-0 font-mono text-[11px] tabular-nums text-mute">
                              {l.kcal} · P {Math.round(l.protein)}
                              {l.net >= 1 ? ` · C ${Math.round(l.net)}` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {Math.abs(off) > 100 && (
                    <p className="font-mono text-[11px] text-warn">{off > 0 ? `${off} over` : `${-off} short`} — adjust the extras on the day</p>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </div>
    </>
  );
}
