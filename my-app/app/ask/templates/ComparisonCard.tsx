import { PlayerCardBody, type PlayerRow } from './PlayerCard'

export default function ComparisonCard({ rows }: { rows: PlayerRow[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {rows.map((row, i) => (
        <PlayerCardBody key={`${row.player_id}-${i}`} row={row} />
      ))}
    </div>
  )
}
