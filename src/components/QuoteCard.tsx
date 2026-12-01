import type { Quote } from "@/lib/quotes";

/** Off-white "page" with a typewritten line — the Pinterest bit. */
export function QuoteCard({ quote, compact }: { quote: Quote; compact?: boolean }) {
  const arabic = /[؀-ۿ]/.test(quote.text);
  return (
    <figure className={`paper rise relative rotate-[-0.6deg] rounded-[3px] ${compact ? "px-5 py-5" : "px-6 py-8"}`}>
      <blockquote
        dir={arabic ? "rtl" : "ltr"}
        className={`font-mono font-bold leading-snug tracking-tight ${compact ? "text-lg" : "text-2xl"} ${
          quote.text.length < 34 ? "uppercase" : ""
        }`}
      >
        {quote.text}
      </blockquote>
      {quote.by && <figcaption className="mt-3 font-mono text-xs tracking-wide text-black/55">— {quote.by}</figcaption>}
    </figure>
  );
}
