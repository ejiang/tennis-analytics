import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import MatchFilters from './MatchFilters'
import { API_URL } from '@/lib/api'

const MATCH_LIMIT = 20

type Player = {
  player_id: number
  name_first: string
  name_last: string
  hand: string
  dob: number
  ioc: string
  height: number | null
  rank: number | null
  rank_points: number | null
  ranking_date: number | null
}

type StatRow = { wins: number; losses: number }
type SurfaceRow = StatRow & { surface: string }
type LevelRow = StatRow & { tourney_level: string }

type Stats = {
  overall: StatRow
  by_surface: SurfaceRow[]
  by_level: LevelRow[]
}

type Match = {
  tourney_name: string
  tourney_level: string
  tourney_date: number
  surface: string
  round: string
  score: string
  minutes: number | null
  match_type: string
  winner_id: number
  winner_name: string
  winner_rank: number | null
  loser_id: number
  loser_name: string
  loser_rank: number | null
}

const HAND: Record<string, string> = { R: 'Right', L: 'Left', U: '—' }
const LEVEL_LABEL: Record<string, string> = {
  G: 'Grand Slam', M: 'Masters', A: 'Tour', C: 'Challenger',
  S: 'Satellite', F: 'Finals', D: 'Davis Cup', E: 'Exhibition',
}

function age(dob: number) {
  const s = String(dob)
  const birth = new Date(parseInt(s.slice(0, 4)), parseInt(s.slice(4, 6)) - 1, parseInt(s.slice(6, 8)))
  return Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 3600 * 1000))
}

function formatDate(yyyymmdd: number) {
  const s = String(yyyymmdd)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

function winPct(wins: number, losses: number) {
  const total = wins + losses
  if (!total) return '—'
  return `${Math.round((wins / total) * 100)}%`
}

function WLBar({ wins, losses }: { wins: number; losses: number }) {
  const total = wins + losses;
  const pct = total ? (wins / total) * 100 : 0;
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

async function fetchPlayer(id: string): Promise<Player | null> {
  const res = await fetch(`${API_URL}/players/${id}`)
  if (res.status === 404) return null
  return res.json()
}

async function fetchStats(id: string): Promise<Stats> {
  const res = await fetch(`${API_URL}/players/${id}/stats`)
  return res.json()
}

async function fetchMatches(id: string, params: URLSearchParams) {
  const res = await fetch(`${API_URL}/players/${id}/matches?${params}`)
  return res.json() as Promise<{ matches: Match[]; limit: number; offset: number }>
}

async function fetchYears(): Promise<number[]> {
  const res = await fetch(`${API_URL}/rankings/years`)
  if (!res.ok) return []
  return res.json()
}

export default async function PlayerPage({ params, searchParams }: PageProps<'/players/[id]'>) {
  const { id } = await params
  const { year, surface, match_type, page: pageParam } = await searchParams

  const page = Math.max(1, parseInt(String(pageParam ?? '1')))
  const offset = (page - 1) * MATCH_LIMIT

  const matchParams = new URLSearchParams({ limit: String(MATCH_LIMIT), offset: String(offset) })
  if (year) matchParams.set('year', String(year))
  if (surface) matchParams.set('surface', String(surface))
  if (match_type) matchParams.set('match_type', String(match_type))

  const [player, stats, matchData, years] = await Promise.all([
    fetchPlayer(id),
    fetchStats(id),
    fetchMatches(id, matchParams),
    fetchYears(),
  ])

  if (!player) return <p className="text-muted-foreground">Player not found.</p>

  const hasPrev = page > 1
  const hasNext = matchData.matches.length === MATCH_LIMIT

  function pageLink(p: number) {
    const ps = new URLSearchParams(matchParams)
    ps.set('page', String(p))
    return `/players/${id}?${ps}`
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-2xl font-bold">{player.name_first} {player.name_last}</h1>
          {player.rank && <Badge variant="secondary">#{player.rank}</Badge>}
        </div>
        <p className="text-muted-foreground text-sm">{player.ioc}</p>
      </div>

      {/* Bio */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Hand',    value: HAND[player.hand] ?? player.hand },
          { label: 'Height',  value: player.height ? `${player.height} cm` : '—' },
          { label: 'Age',     value: player.dob ? String(age(player.dob)) : '—' },
          { label: 'Points',  value: player.rank_points?.toLocaleString() ?? '—' },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg border border-border p-3">
            <div className="text-xs text-muted-foreground mb-1">{label}</div>
            <div className="font-semibold">{value}</div>
          </div>
        ))}
      </div>

      {/* Career stats */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Career stats (main tour)
        </h2>
        <div className="grid sm:grid-cols-2 gap-6">
          {/* Overall */}
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Overall</div>
            <WLBar wins={stats.overall.wins} losses={stats.overall.losses} />
          </div>

          {/* By surface */}
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">By surface</div>
            {stats.by_surface
              .filter((r) => ['Hard', 'Clay', 'Grass'].includes(r.surface))
              .map((r) => (
                <div key={r.surface} className="flex items-center gap-3">
                  <span className="w-14 text-xs text-muted-foreground">{r.surface}</span>
                  <div className="flex-1">
                    <WLBar wins={r.wins} losses={r.losses} />
                  </div>
                </div>
              ))}
          </div>

          {/* By level */}
          <div className="space-y-2 sm:col-span-2">
            <div className="text-xs text-muted-foreground">By tournament level</div>
            <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
              {stats.by_level
                .filter((r) => ['G', 'M', 'A', 'F'].includes(r.tourney_level))
                .map((r) => (
                  <div key={r.tourney_level} className="flex items-center gap-3">
                    <span className="w-24 text-xs text-muted-foreground shrink-0">
                      {LEVEL_LABEL[r.tourney_level]}
                    </span>
                    <div className="flex-1">
                      <WLBar wins={r.wins} losses={r.losses} />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Match history */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Match history
          </h2>
          <span className="text-xs text-muted-foreground">
            #{offset + 1}–#{offset + matchData.matches.length}
          </span>
        </div>

        <MatchFilters
          years={years}
          selectedYear={String(year ?? '')}
          selectedSurface={String(surface ?? '')}
          selectedMatchType={String(match_type ?? '')}
        />

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="pb-2 w-6"></th>
              <th className="pb-2">Tournament</th>
              <th className="pb-2 hidden sm:table-cell">Surface</th>
              <th className="pb-2">Round</th>
              <th className="pb-2">Opponent</th>
              <th className="pb-2 text-right">Score</th>
            </tr>
          </thead>
          <tbody>
            {matchData.matches.map((m, i) => {
              const won = m.winner_id === parseInt(id)
              const opponent = won ? m.loser_name : m.winner_name
              return (
                <tr key={i} className="border-b border-border/60 hover:bg-muted/40">
                  <td className={`py-2 font-semibold text-xs ${won ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                    {won ? 'W' : 'L'}
                  </td>
                  <td className="py-2">
                    <div>{m.tourney_name}</div>
                    <div className="text-xs text-muted-foreground">{formatDate(m.tourney_date)}</div>
                  </td>
                  <td className="py-2 text-muted-foreground hidden sm:table-cell">{m.surface}</td>
                  <td className="py-2 text-muted-foreground">{m.round}</td>
                  <td className="py-2">{opponent}</td>
                  <td className="py-2 text-right tabular-nums text-muted-foreground">{m.score ?? '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {matchData.matches.length === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">No matches found.</p>
        )}

        <div className="flex gap-3 pt-2">
          {hasPrev && (
            <Link href={pageLink(page - 1)} className="px-3 py-1.5 text-sm border border-border rounded hover:bg-muted">
              ← Previous
            </Link>
          )}
          {hasNext && (
            <Link href={pageLink(page + 1)} className="px-3 py-1.5 text-sm border border-border rounded hover:bg-muted">
              Next →
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
