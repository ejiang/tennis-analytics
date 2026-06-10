export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-64 bg-muted rounded" />
        <div className="h-4 w-16 bg-muted rounded" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border p-3 space-y-2">
            <div className="h-3 w-12 bg-muted rounded" />
            <div className="h-5 w-16 bg-muted rounded" />
          </div>
        ))}
      </div>
      <div className="space-y-3">
        <div className="h-4 w-32 bg-muted rounded" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-3 bg-muted rounded" />
        ))}
      </div>
      <div className="space-y-3">
        <div className="h-4 w-32 bg-muted rounded" />
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-10 bg-muted rounded" />
        ))}
      </div>
    </div>
  )
}
