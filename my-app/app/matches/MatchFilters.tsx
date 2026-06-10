'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import TournamentCombobox from './TournamentCombobox'

const ALL = 'all'

const SURFACES    = ['Hard', 'Clay', 'Grass', 'Carpet']
const LEVELS      = [
  { v: 'G', l: 'Grand Slam' }, { v: 'M', l: 'Masters' },
  { v: 'A', l: 'Tour' },       { v: 'C', l: 'Challenger' },
  { v: 'S', l: 'Satellite' },  { v: 'F', l: 'Finals' },
  { v: 'D', l: 'Davis Cup' },  { v: 'E', l: 'Exhibition' },
]
const ROUNDS      = ['F', 'SF', 'QF', 'R16', 'R32', 'R64', 'R128', 'RR']
const MATCH_TYPES = [
  { v: 'main',       l: 'Main tour' },
  { v: 'qual_chall', l: 'Qual / Challenger' },
  { v: 'futures',    l: 'Futures' },
  { v: 'amateur',    l: 'Amateur' },
]

export default function MatchFilters({
  years,
  current,
}: {
  years: number[]
  current: Record<string, string>
  // current.year, current.surface, current.tourney_level, current.round, current.match_type, current.tourney_id
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function navigate(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('page')
    if (value && value !== ALL) params.set(key, value)
    else params.delete(key)
    router.push(`${pathname}?${params}`)
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Select value={current.year || ALL} onValueChange={(v) => navigate('year', v)}>
        <SelectTrigger className="h-9 w-28"><SelectValue placeholder="Year" /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All years</SelectItem>
          {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={current.surface || ALL} onValueChange={(v) => navigate('surface', v)}>
        <SelectTrigger className="h-9 w-32"><SelectValue placeholder="Surface" /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All surfaces</SelectItem>
          {SURFACES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={current.tourney_level || ALL} onValueChange={(v) => navigate('tourney_level', v)}>
        <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Level" /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All levels</SelectItem>
          {LEVELS.map(({ v, l }) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={current.round || ALL} onValueChange={(v) => navigate('round', v)}>
        <SelectTrigger className="h-9 w-28"><SelectValue placeholder="Round" /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All rounds</SelectItem>
          {ROUNDS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={current.match_type || ALL} onValueChange={(v) => navigate('match_type', v)}>
        <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Match type" /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All match types</SelectItem>
          {MATCH_TYPES.map(({ v, l }) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
        </SelectContent>
      </Select>

      {current.year && (
        <TournamentCombobox year={current.year} selectedTourneyId={current.tourney_id ?? ''} />
      )}
    </div>
  )
}
