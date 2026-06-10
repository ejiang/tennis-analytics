export default function Loading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-7 w-48 bg-muted rounded" />
      <div className="h-9 w-64 bg-muted rounded-md" />
      <div className="space-y-2">
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} className="h-10 bg-muted rounded" />
        ))}
      </div>
    </div>
  )
}
