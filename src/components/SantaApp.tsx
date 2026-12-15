"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Person = { slug: string; name: string; claimed: boolean };
type View = { me: { name: string; wishlist: string[] }; giftee: { name: string; wishlist: string[] } };

// photo cards (his ask: meme pictures he sent for some friends) — file in public/santa, focus point for the crop
const PHOTOS: Record<string, string> = {
  ibi: "72% 30%",
  yahya: "50% 38%",
  ali: "50% 55%",
  seif: "45% 30%",
  zaid: "50% 42%",
  mylo: "50% 40%",
};

// one line under the name for whoever drew that person (his ask)
const REVEAL_LINE: Record<string, string> = {
  Zaid: "You got Zaid, الله يكون بعونك",
};

const KEY = "santa-session"; // this phone's session key (never the PIN), so it opens straight away next time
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
    return (await r.json()) as { ok: boolean; error?: string; token?: string; people?: Person[] } & Partial<View>;
  } catch {
    return { ok: false, error: "No connection, try again." };
  }
}

export function SantaApp() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [picked, setPicked] = useState<Person | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await api({ action: "list" });
    if (r.ok && r.people) setPeople(r.people);
    else setErr(r.error ?? "Couldn't load the names.");
  }, []);

  useEffect(() => {
    (async () => {
      const t = store.get<string>(KEY);
      if (t) {
        const r = await api({ action: "open", token: t });
        if (r.ok && r.me) (setToken(t), setView(r as View));
        else if (r.error === "signed_out") store.set(KEY, null);
      }
      load();
    })();
  }, [load]);

  const leave = () => {
    if (token) api({ action: "leave", token });
    store.set(KEY, null);
    setView(null);
    setToken(null);
    load();
  };

  if (view && token) return <Mine view={view} token={token} onLeave={leave} onSaved={setView} />;

  return (
    <>
      <header className="text-center">
        <h1 className="santa-title">
          Secret Santa<span className="text-[var(--s-gold)]">.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[var(--s-snow)]/75">Find your name. Pick a 4-digit PIN the first time.</p>
        {err && <p className="mt-3 text-sm text-[#ff9b8f]">{err}</p>}
      </header>

      <section className="mt-10 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4" aria-label="Names">
        {!people && Array.from({ length: 13 }, (_, i) => <div key={i} className="santa-tag santa-tag--ghost" />)}
        {people?.map((p, i) => (
          <button
            key={p.slug}
            onClick={() => setPicked(p)}
            className={`santa-tag ${PHOTOS[p.slug] ? "santa-tag--photo" : ""}`}
            style={{
              ["--tilt" as string]: `${((i * 37) % 7) - 3}deg`,
              ...(PHOTOS[p.slug] ? { ["--photo" as string]: `url("/santa/${p.slug}.jpg")`, ["--pos" as string]: PHOTOS[p.slug] } : {}),
            }}
          >
            <span className="santa-tag-name">{p.name}</span>
            <span className="santa-tag-state">{p.claimed ? "opened" : "not yet"}</span>
          </button>
        ))}
      </section>

      {picked && (
        <PinSheet
          person={picked}
          onClose={() => setPicked(null)}
          onOpen={(v, t) => {
            store.set(KEY, t);
            setToken(t);
            setView(v);
            setPicked(null);
          }}
          onTaken={load}
        />
      )}
    </>
  );
}

function PinSheet({ person, onClose, onOpen, onTaken }: { person: Person; onClose: () => void; onOpen: (v: View, token: string) => void; onTaken: () => void }) {
  const first = !person.claimed;
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  // no "not me" button (his edit): tap outside or press Escape to close
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!/^\d{4}$/.test(a)) return setErr("4 digits.");
    if (first && a !== b) return setErr("The two PINs don't match.");
    setBusy(true);
    const r = await api({ action: first ? "claim" : "login", slug: person.slug, pin: a });
    setBusy(false);
    if (r.ok && r.me && r.token) return onOpen(r as View, r.token);
    if (r.error === "taken") {
      setErr(`${person.name} was just opened on another phone. If that wasn't you, tell Hamzeh.`);
      onTaken();
      return;
    }
    setErr(r.error ?? "Something went wrong.");
  };

  const pinInput = (v: string, set: (s: string) => void, id: string, label: string, r?: React.Ref<HTMLInputElement>) => (
    <label className="block" htmlFor={id}>
      <span className="text-[13px] text-[var(--s-ink)]/70">{label}</span>
      <input
        ref={r}
        id={id}
        value={v}
        onChange={(e) => set(e.target.value.replace(/\D/g, "").slice(0, 4))}
        inputMode="numeric"
        autoComplete="off"
        className="santa-pin mt-1"
        placeholder="• • • •"
      />
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/60 p-3 sm:place-items-center" onClick={onClose}>
      <form onSubmit={go} onClick={(e) => e.stopPropagation()} className="santa-card w-full max-w-sm p-6">
        <h2 className="santa-h2">{person.name}?</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--s-ink)]/75">{first ? "Pick a 4-digit PIN." : "Enter your 4-digit PIN."}</p>
        <div className="mt-4 space-y-3">
          {pinInput(a, setA, "pin-a", "PIN", ref)}
          {first && pinInput(b, setB, "pin-b", "Confirm PIN")}
        </div>
        {err && <p className="mt-3 text-[13px] text-[var(--s-red)]">{err}</p>}
        <button disabled={busy} className="santa-btn mt-5 w-full">
          {busy ? "…" : "confirm"}
        </button>
      </form>
    </div>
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
          not you? switch
        </button>
      </header>

      {!open ? (
        <section className="mt-10 flex flex-col items-center text-center">
          <h1 className="santa-title">Your match is in here.</h1>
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
            {REVEAL_LINE[view.giftee.name] && (
              <p dir="auto" className="mt-3 text-[17px] font-semibold text-[var(--s-ink)]/80">
                {REVEAL_LINE[view.giftee.name]}
              </p>
            )}
            <p className="mt-4 text-[13px] font-semibold text-[var(--s-ink)]/60">{view.giftee.name}&apos;s wishlist</p>
            {view.giftee.wishlist.length ? (
              <ol className="santa-list mt-2">
                {view.giftee.wishlist.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-[14px] leading-relaxed text-[var(--s-ink)]/60">
                Nothing yet, check later.
              </p>
            )}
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
      <p className="mt-1 text-[14px] leading-relaxed text-[var(--s-ink)]/70">Whoever got you sees this.</p>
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
              placeholder={i === 0 ? "e.g. size M hoodie…" : ""}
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
