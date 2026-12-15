import type { Metadata, Viewport } from "next";
import { SantaApp } from "@/components/SantaApp";
import { SantaChase } from "@/components/SantaChase";

export const metadata: Metadata = {
  title: { absolute: "Secret Santa" },
  description: "Find your name, set a PIN, and see who you're getting a gift for. Add your wishlist.",
  openGraph: { title: "Secret Santa", description: "Find your name, see who you got, add your wishlist." },
};

export const viewport: Viewport = { themeColor: "#0b1f17" };

export default function SantaPage() {
  return (
    <div className="santa relative min-h-dvh overflow-x-clip">
      <SantaChase />
      <main className="relative mx-auto w-full max-w-[880px] px-4 pb-16 pt-10 md:pt-16">
        <SantaApp />
      </main>
    </div>
  );
}
