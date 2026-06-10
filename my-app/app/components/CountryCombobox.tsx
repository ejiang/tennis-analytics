'use client'

import { useCombobox } from 'downshift'
import { useState } from 'react'

export default function CountryCombobox({
  countries,
  selected,
  onChange,
  disabled = false,
}: {
  countries: string[]
  selected: string
  onChange: (ioc: string | null) => void
  disabled?: boolean
}) {
  const [filtered, setFiltered] = useState(countries)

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
    defaultInputValue: selected,
    itemToString: (item) => item ?? '',
    onInputValueChange({ inputValue }) {
      const q = inputValue?.toUpperCase() ?? ''
      setFiltered(q ? countries.filter((c) => c.startsWith(q)) : countries)
      if (!inputValue) onChange(null)
    },
    onSelectedItemChange({ selectedItem }) {
      onChange(selectedItem ?? null)
    },
  })

  function clear() {
    setInputValue('')
    selectItem(null)
    onChange(null)
  }

  return (
    <div className="relative">
      <div className="relative">
        <input
          {...getInputProps()}
          placeholder="Country…"
          maxLength={3}
          disabled={disabled}
          className="h-9 w-28 rounded-md border border-input bg-background px-3 text-sm uppercase placeholder:text-muted-foreground placeholder:normal-case focus:outline-none focus:ring-1 focus:ring-ring pr-7 disabled:opacity-50 disabled:cursor-not-allowed"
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

      <ul
        {...getMenuProps()}
        className={[
          'absolute z-50 mt-1 w-28 rounded-md border border-border bg-popover shadow-md text-sm overflow-y-auto max-h-60',
          !(isOpen && filtered.length) && 'hidden',
        ].join(' ')}
      >
        {isOpen && filtered.map((ioc, index) => (
          <li
            key={ioc}
            {...getItemProps({ item: ioc, index })}
            className={[
              'px-3 py-1.5 cursor-pointer',
              highlightedIndex === index ? 'bg-accent text-accent-foreground' : '',
            ].join(' ')}
          >
            {ioc}
          </li>
        ))}
      </ul>
    </div>
  )
}
