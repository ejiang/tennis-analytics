function winPct(wins: number, losses: number) {
  const total = wins + losses
  if (!total) return '—'
  return `${Math.round((wins / total) * 100)}%`
}

export default function WLBar({ wins, losses }: { wins: number; losses: number }) {
  const total = wins + losses
  const pct = total ? (wins / total) * 100 : 0
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-8 text-right tabular-nums text-green-600 dark:text-green-400">{wins}W</span>
      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-8 tabular-nums text-red-500 dark:text-red-400">{losses}L</span>
      <span className="w-9 text-right tabular-nums text-muted-foreground">{winPct(wins, losses)}</span>
    </div>
  )
}
