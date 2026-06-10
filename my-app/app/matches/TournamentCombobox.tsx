'use client'

import { useCombobox } from 'downshift'
import { useEffect, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { API_URL } from '@/lib/api'

type Tournament = {
  tourney_id: string
  tourney_name: string
}

export default function TournamentCombobox({
  year,
  selectedTourneyId,
}: {
  year: string
  selectedTourneyId: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [all, setAll] = useState<Tournament[]>([])
  const [filtered, setFiltered] = useState<Tournament[]>([])

  useEffect(() => {
    if (!year) { setAll([]); setFiltered([]); return }
    fetch(`${API_URL}/matches/tournaments?year=${year}`)
      .then(r => r.json())
      .then((data: Tournament[]) => {
        setAll(data)
        setFiltered(data)
        if (selectedTourneyId) {
          const found = data.find(t => t.tourney_id === selectedTourneyId)
          if (found) setInputValue(found.tourney_name)
        }
      })
  }, [year])

  function navigate(tourneyId: string | null) {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('page')
    if (tourneyId) params.set('tourney_id', tourneyId)
    else params.delete('tourney_id')
    router.push(`${pathname}?${params}`)
  }

  const {
    isOpen,
    getMenuProps,
    getInputProps,
    getItemProps,
    highlightedIndex,
    setInputValue,
    selectItem,
  } = useCombobox({
    items: filtered,
    itemToString: (item) => item?.tourney_name ?? '',
    onInputValueChange({ inputValue }) {
      const q = inputValue?.toLowerCase() ?? ''
      setFiltered(q ? all.filter(t => t.tourney_name.toLowerCase().includes(q)) : all)
      if (!inputValue) navigate(null)
    },
    onSelectedItemChange({ selectedItem }) {
      if (!selectedItem) return
      navigate(selectedItem.tourney_id)
    },
  })

  function clear() {
    setInputValue('')
    selectItem(null)
    navigate(null)
  }

  return (
    <div className="relative">
      <div className="relative">
        <input
          {...getInputProps()}
          placeholder="Tournament…"
          className="h-9 w-52 rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring pr-7"
        />
        {selectedTourneyId && (
          <button
            onClick={clear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
            aria-label="Clear"
          >
            ✕
          </button>
        )}
      </div>
      <ul
        {...getMenuProps()}
        className={[
          'absolute z-50 mt-1 w-64 rounded-md border border-border bg-popover shadow-md text-sm overflow-y-auto max-h-60',
          !(isOpen && filtered.length) && 'hidden',
        ].join(' ')}
      >
        {isOpen && filtered.map((item, index) => (
          <li
            key={item.tourney_id}
            {...getItemProps({ item, index })}
            className={[
              'px-3 py-2 cursor-pointer',
              highlightedIndex === index ? 'bg-accent text-accent-foreground' : '',
            ].join(' ')}
          >
            {item.tourney_name}
          </li>
        ))}
      </ul>
    </div>
  )
}
