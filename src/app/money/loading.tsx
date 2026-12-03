/** Shown the moment a tab is tapped, while the page loads. */
export default function Loading() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]" aria-busy>
      {[0, 1].map((c) => (
        <div key={c} className="space-y-4">
          {[0, 1].map((k) => (
            <div key={k} className="m-card h-48 animate-pulse p-5">
              <div className="h-3 w-28 rounded bg-cream/10" />
              <div className="mt-6 h-12 w-40 rounded-lg bg-cream/[0.07]" />
              <div className="wicker mt-6 h-2.5 rounded-full opacity-60" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
