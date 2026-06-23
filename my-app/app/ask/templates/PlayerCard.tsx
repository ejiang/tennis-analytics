import Link from 'next/link'
import { iocToFlag } from '@/lib/iocToFlag'

export interface PlayerRow {
  player_id: number
  name: string
  ioc?: string | null
  rank?: number | null
  points?: number | null
  wins?: number | null
  losses?: number | null
  group_label?: string
}

export function PlayerCardBody({ row }: { row: PlayerRow }) {
  const hasRecord = row.wins != null || row.losses != null
  return (
    <div className="border rounded-lg p-4 space-y-3">
      {row.group_label && (
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {row.group_label}
        </div>
      )}
      <div className="flex items-center gap-2">
        {row.ioc && <span className="text-xl leading-none">{iocToFlag(row.ioc)}</span>}
        <Link href={`/players/${row.player_id}`} className="font-semibold hover:underline">
          {row.name}
        </Link>
      </div>
      <div className="flex gap-4 text-sm text-muted-foreground">
        {row.rank != null && (
          <div>
            <span className="font-medium text-foreground">#{row.rank}</span> rank
          </div>
        )}
        {row.points != null && (
          <div>
            <span className="font-medium text-foreground">{row.points}</span> pts
          </div>
        )}
        {hasRecord && (
          <div>
            <span className="font-medium text-foreground">
              {row.wins ?? 0}-{row.losses ?? 0}
            </span>{' '}
            W-L
          </div>
        )}
      </div>
    </div>
  )
}

export default function PlayerCard({ rows }: { rows: PlayerRow[] }) {
  const row = rows[0]
  if (!row) return null
  return <PlayerCardBody row={row} />
}
