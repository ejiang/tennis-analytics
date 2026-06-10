'use client'

import { useCombobox } from 'downshift'
import { useRef, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { API_URL } from '@/lib/api'

type PlayerHit = {
  player_id: number
  name_first: string
  name_last: string
  ioc: string
  rank: number | null
  match_count: number
}

function playerLabel(p: PlayerHit) {
  return `${p.name_first} ${p.name_last}`
}

export default function PlayerCombobox({
  paramName,
  placeholder,
  initialPlayer,
}: {
  paramName: 'player_a' | 'player_b'
  placeholder: string
  initialPlayer: PlayerHit | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [items, setItems] = useState<PlayerHit[]>([])
  const [selected, setSelected] = useState<PlayerHit | null>(initialPlayer)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function pushParam(id: number | null) {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('page')
    if (id) params.set(paramName, String(id))
    else params.delete(paramName)
    router.push(`${pathname}?${params}`)
  }

  async function fetchPlayers(q: string) {
    if (!q.trim()) { setItems([]); return }
    const res = await fetch(`${API_URL}/players?q=${encodeURIComponent(q)}&limit=8`)
    const data = await res.json()
    setItems(data.players ?? [])
  }

  const {
    isOpen,
    getMenuProps,
    getInputProps,
    getItemProps,
    highlightedIndex,
    setInputValue,
  } = useCombobox({
    items,
    itemToString: playerLabel,
    defaultInputValue: initialPlayer ? playerLabel(initialPlayer) : '',
    onInputValueChange({ inputValue }) {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => fetchPlayers(inputValue ?? ''), 300)
    },
    onSelectedItemChange({ selectedItem }) {
      if (!selectedItem) return
      setSelected(selectedItem)
      setItems([])
      pushParam(selectedItem.player_id)
    },
  })

  function clear() {
    setSelected(null)
    setInputValue('')
    setItems([])
    pushParam(null)
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-1">
        <div className="relative">
          <input
            {...getInputProps()}
            placeholder={placeholder}
            className="h-9 w-52 rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring pr-8"
          />
          {selected && (
            <button
              onClick={clear}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
              aria-label="Clear"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <ul
        {...getMenuProps()}
        className={[
          'absolute z-50 mt-1 w-64 rounded-md border border-border bg-popover shadow-md text-sm overflow-hidden',
          !(isOpen && items.length) && 'hidden',
        ].join(' ')}
      >
        {isOpen && items.map((item, index) => (
          <li
            key={item.player_id}
            {...getItemProps({ item, index })}
            className={[
              'flex items-center justify-between px-3 py-2 cursor-pointer',
              highlightedIndex === index ? 'bg-accent text-accent-foreground' : '',
            ].join(' ')}
          >
            <span>{playerLabel(item)}</span>
            <span className="text-xs text-muted-foreground">
              {item.ioc}{item.rank ? ` · #${item.rank}` : ''} · ({item.match_count.toLocaleString()})
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
