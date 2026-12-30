import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Flashlight } from "@/components/Flashlight";
import { RegisterSW } from "@/components/RegisterSW";
import { SIDE_SCRIPT } from "@/lib/sidebar";
import "@fontsource-variable/inter-tight";
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/noto-kufi-arabic/arabic-700.css";
import "@fontsource/noto-kufi-arabic/arabic-900.css";
import "@fontsource-variable/fraunces";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/literata";
import "@fontsource-variable/literata/wght-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "htc", template: "%s · htc" },
  description: "Cut, lift and run to the 2 April marathon.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  // private site: keep every page out of search engines
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = {
  themeColor: "#06080b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SIDE_SCRIPT }} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <RegisterSW />
        <Flashlight />
      </body>
    </html>
  );
}
