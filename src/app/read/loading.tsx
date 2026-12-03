/** Shown the moment a tab is tapped, while the page loads. */
export default function Loading() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]" aria-busy>
      {[0, 1].map((c) => (
        <div key={c} className="space-y-4">
          {[0, 1].map((k) => (
            <div key={k} className="r-card h-44 animate-pulse p-5">
              <div className="h-3 w-28 rounded bg-parch/10" />
              <div className="mt-6 h-10 w-48 rounded-lg bg-parch/[0.07]" />
              <div className="r-track mt-6 h-2 rounded-full" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
