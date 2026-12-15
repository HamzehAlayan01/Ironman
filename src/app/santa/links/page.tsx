import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SantaLinks } from "@/components/SantaLinks";
import { allRows } from "@/lib/santaStore";
import { createClient, supabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: { absolute: "Secret Santa · links" } };
export const dynamic = "force-dynamic";

/** Organiser only (behind his login — middleware opens exactly /santa, not this): one private link per person. */
export default async function SantaLinksPage() {
  if (supabaseConfigured()) {
    const sb = await createClient();
    const { data } = await sb.auth.getClaims();
    if (!data?.claims?.sub) redirect("/login");
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const rows = (await allRows()).sort((a, b) => a.name.localeCompare(b.name));
  const links = rows.map((r) => ({ name: r.name, url: `${proto}://${host}/santa#k=${r.token}`, opened: !!r.opened_at }));

  return (
    <div className="santa relative min-h-dvh">
      <main className="relative mx-auto w-full max-w-[720px] px-4 pb-16 pt-10">
        <p className="santa-kicker">organiser</p>
        <h1 className="santa-title mt-1 !text-[44px]">Send the links.</h1>
        <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-[var(--s-snow)]/75">
          One private link per person — send each one to that person only. Whoever holds a link sees that person&apos;s match, so
          don&apos;t open anyone else&apos;s. This page never shows who got whom.
        </p>
        <SantaLinks links={links} />
      </main>
    </div>
  );
}
