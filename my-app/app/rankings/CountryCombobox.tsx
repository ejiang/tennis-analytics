'use client'

import { useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import CountryCombobox from '@/app/components/CountryCombobox'

export default function RankingsCountryCombobox({
  countries,
  selected,
}: {
  countries: string[]
  selected: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  function push(ioc: string | null) {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('page')
    if (ioc) params.set('ioc', ioc)
    else params.delete('ioc')
    startTransition(() => router.push(`/rankings?${params}`))
  }

  return <CountryCombobox countries={countries} selected={selected} onChange={push} disabled={isPending} />
}
