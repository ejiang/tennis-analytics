import { Suspense } from 'react'
import Link from 'next/link'
import PlayerModal from '@/app/components/PlayerModal'
import PlayerCombobox from './PlayerCombobox'
import MatchFilters from './MatchFilters'
import { API_URL } from '@/lib/api'

const LIMIT = 50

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

type PlayerHit = {
  player_id: number
  name_first: string
  name_last: string
  ioc: string
  rank: number | null
}

async function fetchMatches(params: URLSearchParams): Promise<Match[]> {
  const res = await fetch(`${API_URL}/matches?${params}`)
  if (!res.ok) return []
  const data = await res.json()
  return data.matches ?? []
}

async function fetchPlayer(id: string): Promise<PlayerHit | null> {
  const res = await fetch(`${API_URL}/players/${id}`)
  if (!res.ok) return null
  const p = await res.json()
  return { player_id: p.player_id, name_first: p.name_first, name_last: p.name_last, ioc: p.ioc, rank: p.rank }
}

async function fetchYears(): Promise<number[]> {
  const res = await fetch(`${API_URL}/rankings/years`)
  if (!res.ok) return []
  return res.json()
}

function formatDate(yyyymmdd: number) {
  const s = String(yyyymmdd)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

export default async function MatchesPage({ searchParams }: PageProps<'/matches'>) {
  const sp = await searchParams
  const player_a_id   = sp.player_a     ? String(sp.player_a)     : null
  const player_b_id   = sp.player_b     ? String(sp.player_b)     : null
  const year          = sp.year         ? String(sp.year)         : null
  const surface       = sp.surface      ? String(sp.surface)      : null
  const tourney_level = sp.tourney_level ? String(sp.tourney_level) : null
  const round         = sp.round        ? String(sp.round)        : null
  const match_type    = sp.match_type   ? String(sp.match_type)   : null
  const tourney_id    = sp.tourney_id   ? String(sp.tourney_id)   : null
  const page         = Math.max(1, parseInt(String(sp.page ?? '1')))
  const offset       = (page - 1) * LIMIT

  const matchParams = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) })
  if (player_a_id)   matchParams.set('player_a', player_a_id)
  if (player_b_id)   matchParams.set('player_b', player_b_id)
  if (year)          matchParams.set('year', year)
  if (surface)       matchParams.set('surface', surface)
  if (tourney_level) matchParams.set('tourney_level', tourney_level)
  if (round)         matchParams.set('round', round)
  if (match_type)    matchParams.set('match_type', match_type)
  if (tourney_id)    matchParams.set('tourney_id', tourney_id)

  const fetches: Promise<unknown>[] = [fetchMatches(matchParams), fetchYears()]
  if (player_a_id) fetches.push(fetchPlayer(player_a_id))
  if (player_b_id) fetches.push(fetchPlayer(player_b_id))

  const [matches, years, playerA, playerB] = await Promise.all(fetches) as [Match[], number[], PlayerHit | null, PlayerHit | null]

  const hasPrev = page > 1
  const hasNext = matches.length === LIMIT

  function pageLink(p: number) {
    const ps = new URLSearchParams(matchParams)
    ps.set('page', String(p))
    return `/matches?${ps}`
  }

  const isH2H = !!player_a_id && !!player_b_id
  const heading = isH2H
    ? `${playerA?.name_first} ${playerA?.name_last} vs ${playerB?.name_first} ${playerB?.name_last}`
    : player_a_id
      ? `${playerA?.name_first} ${playerA?.name_last} — Matches`
      : 'Matches'

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">{heading}</h1>

      {/* Player pickers */}
      <div className="flex flex-wrap items-center gap-2">
        <Suspense>
          <PlayerCombobox paramName="player_a" placeholder="Player A…" initialPlayer={playerA ?? null} />
        </Suspense>
        <span className="text-muted-foreground text-sm">vs</span>
        <Suspense>
          <PlayerCombobox paramName="player_b" placeholder="Player B…" initialPlayer={playerB ?? null} />
        </Suspense>
      </div>

      {/* Filters */}
      <Suspense>
        <MatchFilters
          years={years}
          current={{ year: year ?? '', surface: surface ?? '', tourney_level: tourney_level ?? '', round: round ?? '', match_type: match_type ?? '', tourney_id: tourney_id ?? '' }}
        />
      </Suspense>

      {/* Results */}
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="pb-2">Tournament</th>
            <th className="pb-2 hidden sm:table-cell">Surface</th>
            <th className="pb-2">Round</th>
            <th className="pb-2">Winner</th>
            <th className="pb-2">Loser</th>
            <th className="pb-2 text-right">Score</th>
          </tr>
        </thead>
        <tbody>
          {matches.map((m, i) => (
            <tr key={i} className="border-b border-border/60 hover:bg-muted/40">
              <td className="py-2">
                <div>{m.tourney_name}</div>
                <div className="text-xs text-muted-foreground">{formatDate(m.tourney_date)}</div>
              </td>
              <td className="py-2 text-muted-foreground hidden sm:table-cell">{m.surface}</td>
              <td className="py-2 text-muted-foreground">{m.round}</td>
              <td className="py-2">
                <PlayerModal
                  playerId={m.winner_id}
                  displayName={m.winner_name}
                  rank={m.winner_rank ?? 0}
                />
                {m.winner_rank && (
                  <span className="ml-1 text-xs text-muted-foreground">#{m.winner_rank}</span>
                )}
              </td>
              <td className="py-2">
                <PlayerModal
                  playerId={m.loser_id}
                  displayName={m.loser_name}
                  rank={m.loser_rank ?? 0}
                />
                {m.loser_rank && (
                  <span className="ml-1 text-xs text-muted-foreground">#{m.loser_rank}</span>
                )}
              </td>
              <td className="py-2 text-right tabular-nums text-muted-foreground">{m.score ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {matches.length === 0 && (
        <p className="text-sm text-muted-foreground py-8 text-center">No matches found.</p>
      )}

      <div className="flex items-center gap-3">
        {hasPrev && (
          <Link href={pageLink(page - 1)} className="px-3 py-1.5 text-sm border border-border rounded hover:bg-muted">
            ← Previous
          </Link>
        )}
        <span className="text-sm text-muted-foreground">Page {page}</span>
        {hasNext && (
          <Link href={pageLink(page + 1)} className="px-3 py-1.5 text-sm border border-border rounded hover:bg-muted">
            Next →
          </Link>
        )}
      </div>
    </div>
  )
}
