import WLBar from '@/app/components/WLBar'

export interface StatBreakdownRow {
  category: string
  wins: number
  losses: number
}

export default function StatBreakdown({ rows }: { rows: StatBreakdownRow[] }) {
  if (rows.length === 0) return null

  return (
    <div className="border rounded-lg p-4 space-y-2">
      {rows.map((row) => (
        <div key={row.category} className="flex items-center gap-3">
          <span className="w-24 text-sm text-muted-foreground shrink-0">{row.category}</span>
          <div className="flex-1">
            <WLBar wins={row.wins} losses={row.losses} />
          </div>
        </div>
      ))}
    </div>
  )
}
