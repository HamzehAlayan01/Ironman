import type { Quote } from "@/lib/quotes";
import { QuoteShuffle } from "./QuoteShuffle";
import { QuoteSky } from "./QuoteSky";

const isArabic = (s: string) => /[؀-ۿ]/.test(s);

/**
 * The quote, on indigo night silk (his "90s night" palette, 2 Dec). `live` = where the slow three.js sky runs;
 * without it (or without WebGL / with reduced motion) it's the same colours, still.
 */
export function QuoteCard({ quote, compact, live, shuffle }: { quote: Quote; compact?: boolean; live?: "desktop" | "mobile" | "both"; shuffle?: string }) {
  const arabic = isArabic(quote.text);
  return (
    <figure className={`night-quote rise relative isolate overflow-hidden rounded-2xl ${compact ? "px-5 py-6" : "px-6 py-9"}`}>
      {live && <QuoteSky where={live} />}
      <blockquote
        dir={arabic ? "rtl" : "ltr"}
        className={`relative font-bold leading-snug tracking-tight text-[#eceef8] ${arabic ? "font-arabic leading-relaxed" : "font-mono"} ${
          compact ? "text-lg" : "text-2xl"
        } ${!arabic && quote.text.length < 34 ? "uppercase" : ""}`}
      >
        {quote.text}
      </blockquote>
      {(quote.by || shuffle) && (
        <figcaption className="relative mt-3 flex items-baseline justify-between gap-3 font-mono text-xs tracking-wide text-[#9aa6d8]">
          <span>{quote.by ? `— ${quote.by}` : ""}</span>
          {shuffle && <QuoteShuffle date={shuffle} />}
        </figcaption>
      )}
    </figure>
  );
}
