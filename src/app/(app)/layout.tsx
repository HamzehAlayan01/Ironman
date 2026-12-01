import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { Header } from "@/components/Header";
import { getApp } from "@/lib/load";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const { data, game } = await getApp();
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      {data.demo && (
        <div className="bg-xp/20 px-4 py-1.5 text-center text-xs text-xp">
          Demo mode — sample data, nothing is saved. Add Supabase keys to go live.
        </div>
      )}
      <Header game={game} />
      <main className="flex-1 space-y-4 px-4 pb-28 pt-2">{children}</main>
      <BottomNav />
    </div>
  );
}
