export default function Loading() {
  return (
    <div className="space-y-4" aria-busy>
      <div className="sheet h-72 animate-pulse opacity-60" />
      <div className="sheet h-24 animate-pulse opacity-40" />
    </div>
  );
}
