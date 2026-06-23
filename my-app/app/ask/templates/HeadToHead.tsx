import Link from 'next/link'

export interface HeadToHeadRow {
  player_a_id: number
  player_a_name: string
  player_b_id: number
  player_b_name: string
  wins_a: number
  wins_b: number
  last_meeting_date?: number | null
  last_meeting_surface?: string | null
  last_meeting_winner_name?: string | null
}

function formatDate(yyyymmdd: number) {
  const s = String(yyyymmdd)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

export default function HeadToHead({ rows }: { rows: HeadToHeadRow[] }) {
  const row = rows[0]
  if (!row) return null

  const total = row.wins_a + row.wins_b
  const pctA = total ? (row.wins_a / total) * 100 : 50

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between text-sm font-semibold">
        <Link href={`/players/${row.player_a_id}`} className="hover:underline">
          {row.player_a_name}
        </Link>
        <span className="text-muted-foreground font-normal">vs</span>
        <Link href={`/players/${row.player_b_id}`} className="hover:underline">
          {row.player_b_name}
        </Link>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <span className="w-8 text-right tabular-nums">{row.wins_a}</span>
        <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden flex">
          <div className="h-full bg-blue-500" style={{ width: `${pctA}%` }} />
          <div className="h-full bg-orange-500 flex-1" />
        </div>
        <span className="w-8 tabular-nums">{row.wins_b}</span>
      </div>

      {row.last_meeting_date && (
        <p className="text-xs text-muted-foreground">
          Last met {formatDate(row.last_meeting_date)}
          {row.last_meeting_surface && ` on ${row.last_meeting_surface}`}
          {row.last_meeting_winner_name && ` — won by ${row.last_meeting_winner_name}`}
        </p>
      )}
    </div>
  )
}
