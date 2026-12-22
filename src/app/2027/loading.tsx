/** Shown the moment a tab is tapped, while the page loads. */
export default function Loading() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_1fr]" aria-busy>
      <div className="y-card grid aspect-square max-h-[480px] animate-pulse place-items-center">
        <div className="h-64 w-64 rounded-full border border-gilt/10" />
      </div>
      <div className="space-y-5">
        {[0, 1].map((k) => (
          <div key={k} className="y-card h-44 animate-pulse p-5">
            <div className="h-3 w-28 rounded bg-ivory/10" />
            <div className="mt-6 h-8 w-48 rounded-lg bg-ivory/[0.06]" />
          </div>
        ))}
      </div>
    </div>
  );
}
