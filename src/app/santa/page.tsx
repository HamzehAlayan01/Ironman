import type { Metadata, Viewport } from "next";
import { SantaApp } from "@/components/SantaApp";

export const metadata: Metadata = {
  title: { absolute: "Secret Santa" },
  description: "Find your name, set a PIN, and see who you're getting a gift for. Add your wishlist.",
  openGraph: { title: "Secret Santa", description: "Find your name, see who you got, add your wishlist." },
};

export const viewport: Viewport = { themeColor: "#0b1f17" };

export default function SantaPage() {
  return (
    <div className="santa relative min-h-dvh overflow-x-clip">
      <div className="santa-snow" aria-hidden />
      <div className="santa-snow santa-snow--far" aria-hidden />
      <main className="relative mx-auto w-full max-w-[880px] px-4 pb-16 pt-10 md:pt-16">
        <SantaApp />
      </main>
    </div>
  );
}
