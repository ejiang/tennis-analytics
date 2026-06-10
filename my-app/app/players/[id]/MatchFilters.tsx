'use client'

import { useRouter, usePathname } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const SURFACES = ['Hard', 'Clay', 'Grass', 'Carpet']
const MATCH_TYPES = [
  { value: 'main',       label: 'Main tour' },
  { value: 'qual_chall', label: 'Qual / Challenger' },
  { value: 'futures',    label: 'Futures' },
  { value: 'amateur',    label: 'Amateur' },
]

const ALL = 'all'

export default function MatchFilters({
  years,
  selectedYear,
  selectedSurface,
  selectedMatchType,
}: {
  years: number[]
  selectedYear: string
  selectedSurface: string
  selectedMatchType: string
}) {
  const router = useRouter()
  const pathname = usePathname()

  function navigate(overrides: Record<string, string>) {
    const params = new URLSearchParams()
    const merged = {
      year: selectedYear,
      surface: selectedSurface,
      match_type: selectedMatchType,
      ...overrides,
    }
    for (const [k, v] of Object.entries(merged)) {
      if (v && v !== ALL) params.set(k, v)
    }
    router.push(`${pathname}?${params}`)
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Select value={selectedYear || ALL} onValueChange={(v) => navigate({ year: v, page: '1' })}>
        <SelectTrigger className="h-9 w-28">
          <SelectValue placeholder="Year" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All years</SelectItem>
          {years.map((y) => (
            <SelectItem key={y} value={String(y)}>{y}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedSurface || ALL} onValueChange={(v) => navigate({ surface: v, page: '1' })}>
        <SelectTrigger className="h-9 w-32">
          <SelectValue placeholder="Surface" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All surfaces</SelectItem>
          {SURFACES.map((s) => (
            <SelectItem key={s} value={s}>{s}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedMatchType || ALL} onValueChange={(v) => navigate({ match_type: v, page: '1' })}>
        <SelectTrigger className="h-9 w-44">
          <SelectValue placeholder="Match type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All match types</SelectItem>
          {MATCH_TYPES.map((t) => (
            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
