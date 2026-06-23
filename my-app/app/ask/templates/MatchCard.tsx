import Link from 'next/link'

export interface MatchCardRow {
  tourney_name: string
  tourney_date: number
  round: string
  surface?: string | null
  winner_id: number
  winner_name: string
  loser_id: number
  loser_name: string
  score?: string | null
}

function formatDate(yyyymmdd: number) {
  const s = String(yyyymmdd)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

export default function MatchCard({ rows }: { rows: MatchCardRow[] }) {
  const row = rows[0]
  if (!row) return null

  return (
    <div className="border rounded-lg p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold">{row.tourney_name}</span>
        <span className="text-xs text-muted-foreground">
          {formatDate(row.tourney_date)}
          {row.surface && ` · ${row.surface}`} · {row.round}
        </span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <Link href={`/players/${row.winner_id}`} className="font-medium hover:underline">
          {row.winner_name}
        </Link>
        <span className="text-muted-foreground">def.</span>
        <Link href={`/players/${row.loser_id}`} className="hover:underline">
          {row.loser_name}
        </Link>
      </div>
      {row.score && <p className="text-sm tabular-nums text-muted-foreground">{row.score}</p>}
    </div>
  )
}
