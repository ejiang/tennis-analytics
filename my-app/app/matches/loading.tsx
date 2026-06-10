export default function Loading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-7 w-48 bg-muted rounded" />
      <div className="flex gap-2">
        <div className="h-9 w-52 bg-muted rounded-md" />
        <div className="h-9 w-8 bg-muted rounded-md" />
        <div className="h-9 w-52 bg-muted rounded-md" />
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-9 w-28 bg-muted rounded-md" />
        ))}
      </div>
      <div className="space-y-2">
        {Array.from({ length: 15 }).map((_, i) => (
          <div key={i} className="h-12 bg-muted rounded" />
        ))}
      </div>
    </div>
  )
}
