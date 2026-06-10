'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function YearSelect({
  years,
  selectedYear,
}: {
  years: number[]
  selectedYear: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  return (
    <Select
      value={selectedYear}
      disabled={isPending}
      onValueChange={(year) => startTransition(() => router.push(`/rankings?year=${year}`))}
    >
      <SelectTrigger className="h-9 w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {years.map((y) => (
          <SelectItem key={y} value={String(y)}>
            {y}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
