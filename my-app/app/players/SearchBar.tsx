'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import CountryCombobox from '@/app/components/CountryCombobox'

const ALL = 'all'

export default function SearchBar({
  initialQ,
  initialIoc,
  initialHand,
  countries,
}: {
  initialQ: string
  initialIoc: string
  initialHand: string
  countries: string[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [q, setQ] = useState(initialQ)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function push(overrides: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())
    const merged = { q, ioc: initialIoc, hand: initialHand, ...overrides }
    params.delete('page')
    for (const [k, v] of Object.entries(merged)) {
      if (v && v !== ALL) params.set(k, v)
      else params.delete(k)
    }
    router.push(`${pathname}?${params}`)
  }

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => push({ q }), 350)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [q])

  return (
    <div className="flex flex-wrap gap-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search players…"
        className="h-9 rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring w-56"
      />

      <CountryCombobox
        countries={countries}
        selected={initialIoc}
        onChange={(ioc) => push({ ioc: ioc ?? '' })}
      />

      <Select
        value={initialHand || ALL}
        onValueChange={(v) => push({ hand: v })}
      >
        <SelectTrigger className="h-9 w-36">
          <SelectValue placeholder="Hand" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Any hand</SelectItem>
          <SelectItem value="R">Right-handed</SelectItem>
          <SelectItem value="L">Left-handed</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
