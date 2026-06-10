import { Suspense } from 'react'
import Link from 'next/link'
import PlayerModal from '@/app/components/PlayerModal'
import SearchBar from './SearchBar'
import { iocToFlag } from '@/lib/iocToFlag'
import { API_URL } from '@/lib/api'

const LIMIT = 20

type PlayerResult = {
  player_id: number
  name_first: string
  name_last: string
  hand: string
  ioc: string
  height: number | null
  rank: number | null
  points: number | null
}

async function fetchPlayers(params: URLSearchParams): Promise<{ players: PlayerResult[]; offset: number }> {
  const res = await fetch(`${API_URL}/players?${params}`)
  if (!res.ok) return { players: [], offset: 0 }
  return res.json()
}

async function fetchCountries(): Promise<string[]> {
  const res = await fetch(`${API_URL}/rankings/countries`)
  if (!res.ok) return []
  return res.json()
}

export default async function PlayersPage({ searchParams }: PageProps<'/players'>) {
  const { q, ioc, hand, page: pageParam } = await searchParams
  const page = Math.max(1, parseInt(String(pageParam ?? '1')))
  const offset = (page - 1) * LIMIT

  const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset) })
  if (q)   params.set('q', String(q))
  if (ioc) params.set('ioc', String(ioc))
  if (hand) params.set('hand', String(hand))

  const [data, countries] = await Promise.all([fetchPlayers(params), fetchCountries()])

  const hasPrev = page > 1
  const hasNext = data.players.length === LIMIT

  function pageLink(p: number) {
    const ps = new URLSearchParams(params)
    ps.set('page', String(p))
    return `/players?${ps}`
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Players</h1>

      <Suspense>
        <SearchBar
          initialQ={String(q ?? '')}
          initialIoc={String(ioc ?? '')}
          initialHand={String(hand ?? '')}
          countries={countries}
        />
      </Suspense>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="pb-2 w-16">Rank</th>
            <th className="pb-2">Player</th>
            <th className="pb-2 w-24">Country</th>
            <th className="pb-2 w-16 hidden sm:table-cell">Hand</th>
            <th className="pb-2 w-20 hidden sm:table-cell text-right">Height</th>
            <th className="pb-2 w-24 text-right">Points</th>
          </tr>
        </thead>
        <tbody>
          {data.players.map((p) => (
            <tr key={p.player_id} className="border-b border-border/60 hover:bg-muted/40">
              <td className="py-2 text-muted-foreground tabular-nums">
                {p.rank ?? '—'}
              </td>
              <td className="py-2">
                <PlayerModal
                  playerId={p.player_id}
                  displayName={`${p.name_first} ${p.name_last}`}
                  rank={p.rank ?? 0}
                />
              </td>
              <td className="py-2 text-muted-foreground">{iocToFlag(p.ioc)} {p.ioc}</td>
              <td className="py-2 text-muted-foreground hidden sm:table-cell">
                {p.hand === 'R' ? 'Right' : p.hand === 'L' ? 'Left' : '—'}
              </td>
              <td className="py-2 text-right text-muted-foreground hidden sm:table-cell">
                {p.height ? `${p.height} cm` : '—'}
              </td>
              <td className="py-2 text-right tabular-nums text-muted-foreground">
                {p.points?.toLocaleString() ?? '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {data.players.length === 0 && (
        <p className="text-sm text-muted-foreground py-8 text-center">No players found.</p>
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
  )
}
