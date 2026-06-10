import { Suspense } from 'react'
import Link from 'next/link'
import YearSelect from './YearSelect'
import CountryCombobox from './CountryCombobox'
import PlayerModal from '@/app/components/PlayerModal'
import { iocToFlag } from '@/lib/iocToFlag'
import { API_URL } from '@/lib/api'

const LIMIT = 100

type Ranking = {
  ranking_date: number
  rank: number
  player_id: number
  points: number
  name_first: string | null
  name_last: string | null
  ioc: string | null
  prev_rank: number | null
}

function Movement({ rank, prevRank }: { rank: number; prevRank: number | null }) {
  if (prevRank === null) return <span className="text-xs text-blue-500 font-medium">NEW</span>
  const diff = prevRank - rank
  if (diff === 0) return <span className="text-xs text-muted-foreground">—</span>
  if (diff > 0)   return <span className="text-xs text-emerald-600 font-medium">↑{diff}</span>
  return              <span className="text-xs text-red-500 font-medium">↓{Math.abs(diff)}</span>
}

type RankingsResponse = {
  ranking_date: number
  limit: number
  offset: number
  rankings: Ranking[]
}

async function fetchYears(): Promise<number[]> {
  const res = await fetch(`${API_URL}/rankings/years`)
  if (!res.ok) return []
  return res.json()
}

async function fetchCountries(): Promise<string[]> {
  const res = await fetch(`${API_URL}/rankings/countries`)
  if (!res.ok) return []
  return res.json()
}

async function fetchRankings(page: number, year: string, ioc: string | null): Promise<RankingsResponse> {
  const offset = (page - 1) * LIMIT
  const params = new URLSearchParams({ limit: String(LIMIT), offset: String(offset), year })
  if (ioc) params.set('ioc', ioc)
  const res = await fetch(`${API_URL}/rankings?${params}`)
  if (!res.ok) throw new Error('Failed to fetch rankings')
  return res.json()
}

function formatDate(yyyymmdd: number) {
  const s = String(yyyymmdd)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

export default async function RankingsPage({ searchParams }: PageProps<'/rankings'>) {
  const { page: pageParam, year, ioc } = await searchParams
  const page = Math.max(1, parseInt(String(pageParam ?? '1')))
  const selectedYear = String(year ?? new Date().getFullYear())
  const selectedIoc = ioc ? String(ioc).toUpperCase() : null

  const [years, countries, data] = await Promise.all([
    fetchYears(),
    fetchCountries(),
    fetchRankings(page, selectedYear, selectedIoc),
  ])

  const hasPrev = page > 1
  const hasNext = data.rankings.length === LIMIT

  function pageLink(p: number) {
    const params = new URLSearchParams({ year: selectedYear, page: String(p) })
    if (selectedIoc) params.set('ioc', selectedIoc)
    return `/rankings?${params}`
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-xl font-semibold">Rankings</h1>
          <YearSelect years={years} selectedYear={selectedYear} />
          <Suspense>
            <CountryCombobox countries={countries} selected={selectedIoc ?? ''} />
          </Suspense>
          <span className="text-sm text-muted-foreground">{formatDate(data.ranking_date)}</span>
        </div>
        <span className="text-sm text-muted-foreground">
          #{(page - 1) * LIMIT + 1}–#{(page - 1) * LIMIT + data.rankings.length}
        </span>
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground text-xs uppercase tracking-wide">
            <th className="pb-2 w-16">Rank</th>
            <th className="pb-2">Player</th>
            <th className="pb-2 w-16">Country</th>
            <th className="pb-2 w-24 text-right">Points</th>
          </tr>
        </thead>
        <tbody>
          {data.rankings.map((r) => (
            <tr key={r.player_id} className="border-b border-border/60 hover:bg-muted/40">
              <td className="py-2 text-muted-foreground tabular-nums">
                <div className="flex items-center gap-1.5">
                  <span>{r.rank}</span>
                  <Movement rank={r.rank} prevRank={r.prev_rank} />
                </div>
              </td>
              <td className="py-2">
                <PlayerModal
                  playerId={r.player_id}
                  displayName={`${r.name_first} ${r.name_last}`}
                  rank={r.rank}
                />
              </td>
              <td className="py-2 text-muted-foreground">{r.ioc && <>{iocToFlag(r.ioc)} {r.ioc}</>}</td>
              <td className="py-2 text-right tabular-nums">{r.points?.toLocaleString() ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {data.rankings.length === 0 && (
        <p className="text-sm text-muted-foreground py-8 text-center">No players found.</p>
      )}

      <div className="flex gap-3 mt-6">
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
