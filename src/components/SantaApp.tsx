"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Person = { name: string; opened: boolean };
type View = { me: { name: string; wishlist: string[] }; giftee: { name: string; wishlist: string[] } };

const KEY = "santa-key"; // this phone's private-link key, so it opens straight away next time
const SEEN = "santa-seen"; // the unwrap plays once per phone

const store = {
  get<T>(k: string): T | null {
    try {
      return JSON.parse(localStorage.getItem(k) ?? "null");
    } catch {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};

async function api(body: object) {
  try {
    const r = await fetch("/api/santa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await r.json()) as { ok: boolean; error?: string; people?: Person[] } & Partial<View>;
  } catch {
    return { ok: false, error: "No connection — try again." };
  }
}

/** The key arrives in the link's #k=… (never sent to the server in the URL, so it stays out of logs and link
 *  previews); it's kept on this phone and wiped from the address bar. */
function takeKey(): string | null {
  const m = /[#&]k=([A-Za-z0-9_-]{22})/.exec(window.location.hash);
  if (m) {
    store.set(KEY, m[1]);
    history.replaceState(null, "", window.location.pathname);
    return m[1];
  }
  return store.get<string>(KEY);
}

export function SantaApp() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const load = useCallback(async () => {
    const r = await api({ action: "list" });
    if (r.ok && r.people) setPeople(r.people);
    else setErr(r.error ?? "Couldn't load the names.");
  }, []);

  useEffect(() => {
    (async () => {
      const k = takeKey();
      if (k) {
        const r = await api({ action: "open", token: k });
        if (r.ok && r.me) {
          setKey(k);
          setView(r as View);
        } else {
          store.set(KEY, null);
          setErr(r.error ?? "That link doesn't work.");
        }
      }
      setChecking(false);
      load();
    })();
  }, [load]);

  const leave = () => {
    store.set(KEY, null);
    setView(null);
    setKey(null);
    load();
  };

  if (view && key) return <Mine view={view} token={key} onLeave={leave} onSaved={setView} />;

  const opened = people?.filter((p) => p.opened).length ?? 0;
  return (
    <>
      <header className="text-center">
        <p className="santa-kicker">a gift for someone, from someone</p>
        <h1 className="santa-title mt-2">
          Secret Santa<span className="text-[var(--s-gold)]">.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--s-snow)]/75">
          {checking ? "…" : "Open the private link you were sent — it's the only way in, and it's yours alone. Don't forward it."}
        </p>
        {err && <p className="mt-3 text-sm text-[#ff9b8f]">{err}</p>}
        {people && (
          <p className="mt-3 text-[13px] text-[var(--s-snow)]/50">
            {opened} of {people.length} have found out who they got
          </p>
        )}
      </header>

      <section className="mt-10 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4" aria-label="Who's in">
        {!people && Array.from({ length: 13 }, (_, i) => <div key={i} className="santa-tag santa-tag--ghost" />)}
        {people?.map((p, i) => (
          <div key={p.name} className="santa-tag" style={{ ["--tilt" as string]: `${((i * 37) % 7) - 3}deg` }}>
            <span className="santa-hole" aria-hidden />
            <span className="santa-tag-name">{p.name}</span>
            <span className="santa-tag-state">{p.opened ? "opened" : "not yet"}</span>
          </div>
        ))}
      </section>

      <Rules />
    </>
  );
}

function Mine({ view, token, onLeave, onSaved }: { view: View; token: string; onLeave: () => void; onSaved: (v: View) => void }) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const seen = store.get<string[]>(SEEN) ?? [];
    if (seen.includes(view.me.name)) setOpen(true);
  }, [view.me.name]);

  // the giftee's wishlist can change while this is open: look again every minute
  useEffect(() => {
    const id = setInterval(async () => {
      if (document.hidden) return;
      const r = await api({ action: "open", token });
      if (r.ok && r.giftee) onSaved(r as View);
    }, 60000);
    return () => clearInterval(id);
  }, [token, onSaved]);

  const unwrap = () => {
    setPlaying(true);
    setTimeout(() => {
      setOpen(true);
      const seen = store.get<string[]>(SEEN) ?? [];
      store.set(SEEN, [...new Set([...seen, view.me.name])]);
    }, 900);
  };

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <p className="santa-kicker">hi {view.me.name}</p>
        <button onClick={onLeave} className="text-[13px] text-[var(--s-snow)]/55 underline decoration-[var(--s-snow)]/25 underline-offset-4 hover:text-[var(--s-snow)]">
          not you? forget this phone
        </button>
      </header>

      {!open ? (
        <section className="mt-10 flex flex-col items-center text-center">
          <h1 className="santa-title">Your match is in here.</h1>
          <p className="mt-3 text-[15px] text-[var(--s-snow)]/70">Make sure nobody&apos;s looking over your shoulder.</p>
          <button onClick={unwrap} disabled={playing} className={`santa-box mt-10 ${playing ? "is-opening" : ""}`} aria-label="Open the gift">
            <span className="santa-lid" />
            <span className="santa-base" />
            <span className="santa-bow" />
          </button>
          <p className="mt-8 text-[13px] text-[var(--s-snow)]/50">tap the box</p>
        </section>
      ) : (
        <div className="santa-reveal mt-8 grid gap-5 md:grid-cols-2">
          <section className="santa-card p-6 md:p-7">
            <p className="santa-kicker !text-[var(--s-red)]">you&apos;re the secret santa for</p>
            <h1 className="santa-giftee mt-2">{view.giftee.name}</h1>
            <p className="mt-4 text-[13px] font-semibold text-[var(--s-ink)]/60">{view.giftee.name.split(" ")[0]}&apos;s wishlist</p>
            {view.giftee.wishlist.length ? (
              <ol className="santa-list mt-2">
                {view.giftee.wishlist.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--s-ink)]/60">
                Nothing yet. They haven&apos;t written one — check back, it updates here on its own.
              </p>
            )}
            <p className="mt-6 border-t border-[var(--s-ink)]/10 pt-4 text-[12px] text-[var(--s-ink)]/50">Keep it to yourself. That&apos;s the whole game.</p>
          </section>

          <Wishlist view={view} token={token} onSaved={onSaved} />
        </div>
      )}
    </>
  );
}

function Wishlist({ view, token, onSaved }: { view: View; token: string; onSaved: (v: View) => void }) {
  const [items, setItems] = useState<string[]>(view.me.wishlist.length ? view.me.wishlist : [""]);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [err, setErr] = useState<string | null>(null);
  const dirty = JSON.stringify(items.map((s) => s.trim()).filter(Boolean)) !== JSON.stringify(view.me.wishlist);

  const save = async () => {
    setState("saving");
    const r = await api({ action: "save", token, wishlist: items });
    if (r.ok && r.me) {
      onSaved(r as View);
      setItems(r.me.wishlist.length ? r.me.wishlist : [""]);
      setState("saved");
      setErr(null);
    } else {
      setState("error");
      setErr(r.error ?? "Couldn't save.");
    }
  };
  const set = (i: number, v: string) => (setItems(items.map((x, k) => (k === i ? v : x))), setState("idle"));
  const remove = (i: number) => (setItems(items.length > 1 ? items.filter((_, k) => k !== i) : [""]), setState("idle"));
  const add = () => items.length < 12 && (setItems([...items, ""]), setState("idle"));

  return (
    <section className="santa-card santa-card--paper p-6 md:p-7">
      <p className="santa-kicker !text-[var(--s-red)]">your wishlist</p>
      <p className="mt-1 text-[14px] leading-relaxed text-[var(--s-ink)]/70">Whoever got you sees this — and only this. A few ideas makes their life easier.</p>
      <ol className="mt-4 space-y-2">
        {items.map((w, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-right font-serif text-lg text-[var(--s-red)]">{i + 1}.</span>
            <input
              id={`wish-${i}`}
              value={w}
              maxLength={160}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
              placeholder={i === 0 ? "e.g. a good book, size M hoodie…" : ""}
              className="santa-input"
            />
            <button onClick={() => remove(i)} className="grid size-10 shrink-0 place-items-center rounded-full text-[var(--s-ink)]/40 hover:bg-black/5 hover:text-[var(--s-ink)]" aria-label={`Remove ${i + 1}`}>
              ✕
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {items.length < 12 && (
          <button onClick={add} className="santa-btn santa-btn--ghost">
            + add
          </button>
        )}
        <button onClick={save} disabled={state === "saving" || !dirty} className="santa-btn">
          {state === "saving" ? "saving…" : "save"}
        </button>
        <span className="text-[13px] text-[var(--s-ink)]/55" aria-live="polite">
          {state === "saved" && !dirty ? "saved ✓" : state === "error" ? err : dirty ? "not saved yet" : ""}
        </span>
      </div>
    </section>
  );
}

function Rules() {
  const rules = [
    ["Find out", "Open your private link. You see one name: the person you're getting a gift for."],
    ["Keep quiet", "Nobody else can see who you got. Don't give it away."],
    ["Shop", "Their wishlist shows up under their name. Write yours so your Santa has ideas."],
    ["Reveal", "Gifts get handed out together, and everyone guesses who their Santa was."],
  ];
  return (
    <section className="mt-14 grid gap-4 sm:grid-cols-2">
      {rules.map(([t, d], i) => (
        <div key={t} className="flex gap-3">
          <span className="santa-num">{i + 1}</span>
          <div>
            <p className="font-serif text-lg text-[var(--s-snow)]">{t}</p>
            <p className="text-[14px] leading-relaxed text-[var(--s-snow)]/65">{d}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
