import { Suspense } from 'react'
import Link from 'next/link'
import DoublesFilters from './DoublesFilters'
import PlayerModal from '@/app/components/PlayerModal'
import { API_URL } from '@/lib/api'

const LIMIT = 50

type DoublesMatch = {
  tourney_name: string
  tourney_level: string
  tourney_date: number
  surface: string
  round: string
  score: string
  minutes: number | null
  winner1_id: number
  winner1_name: string
  winner1_rank: number | null
  winner2_id: number
  winner2_name: string
  winner2_rank: number | null
  loser1_id: number
  loser1_name: string
  loser1_rank: number | null
  loser2_id: number
  loser2_name: string
  loser2_rank: number | null
}

async function fetchDoubles(params: URLSearchParams): Promise<DoublesMatch[]> {
  const res = await fetch(`${API_URL}/doubles?${params}`)
  if (!res.ok) return []
  const data = await res.json()
  return data.matches ?? []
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

export default async function DoublesPage({ searchParams }: PageProps<'/doubles'>) {
  const sp = await searchParams
  const year          = sp.year          ? String(sp.year)          : null
  const surface       = sp.surface       ? String(sp.surface)       : null
  const tourney_level = sp.tourney_level ? String(sp.tourney_level) : null
  const round         = sp.round         ? String(sp.round)         : null
  const page          = Math.max(1, parseInt(String(sp.page ?? '1')))
  const offset        = (page - 1) * LIMIT

  const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) })
  if (year)          params.set('year', year)
  if (surface)       params.set('surface', surface)
  if (tourney_level) params.set('tourney_level', tourney_level)
  if (round)         params.set('round', round)

  const [matches, years] = await Promise.all([fetchDoubles(params), fetchYears()])

  const hasPrev = page > 1
  const hasNext = matches.length === LIMIT

  function pageLink(p: number) {
    const ps = new URLSearchParams(params)
    ps.set('page', String(p))
    return `/doubles?${ps}`
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Doubles</h1>

      <Suspense>
        <DoublesFilters
          years={years}
          current={{ year: year ?? '', surface: surface ?? '', tourney_level: tourney_level ?? '', round: round ?? '' }}
        />
      </Suspense>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="pb-2">Tournament</th>
            <th className="pb-2 hidden sm:table-cell">Surface</th>
            <th className="pb-2">Round</th>
            <th className="pb-2">Winners</th>
            <th className="pb-2">Losers</th>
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
                <div>
                  <PlayerModal playerId={m.winner1_id} displayName={m.winner1_name} rank={m.winner1_rank ?? 0} />
                </div>
                <div className="text-muted-foreground">
                  <PlayerModal playerId={m.winner2_id} displayName={m.winner2_name} rank={m.winner2_rank ?? 0} />
                </div>
              </td>
              <td className="py-2">
                <div>
                  <PlayerModal playerId={m.loser1_id} displayName={m.loser1_name} rank={m.loser1_rank ?? 0} />
                </div>
                <div className="text-muted-foreground">
                  <PlayerModal playerId={m.loser2_id} displayName={m.loser2_name} rank={m.loser2_rank ?? 0} />
                </div>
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
