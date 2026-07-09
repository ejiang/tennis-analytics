'use client'

import { useState } from 'react'
import type { ResolvedEntity } from '../types'

interface Candidate {
  mention: string
  type: 'player' | 'tournament'
  options: { id: number | string; label: string }[]
}

interface Props {
  candidates: Candidate[]
  onResolved: (resolutions: ResolvedEntity[]) => void
}

export default function ClarificationPicker({ candidates, onResolved }: Props) {
  const [selections, setSelections] = useState<Record<string, ResolvedEntity>>({})

  function pick(candidate: Candidate, option: { id: number | string; label: string }) {
    const next = {
      ...selections,
      [candidate.mention]: { mention: candidate.mention, type: candidate.type, id: option.id, label: option.label },
    }
    setSelections(next)
    const resolvable = candidates.filter((c) => c.options.length > 0)
    if (resolvable.every((c) => next[c.mention])) {
      onResolved(Object.values(next))
    }
  }

  return (
    <div className="space-y-3">
      {candidates.map((c) => (
        <div key={c.mention}>
          <span className="text-sm text-muted-foreground">
            &ldquo;{c.mention}&rdquo; could be:{' '}
          </span>
          {c.options.length === 0 ? (
            <span className="text-sm text-muted-foreground">no matches found</span>
          ) : (
            <div className="inline-flex flex-wrap gap-1 mt-1">
              {c.options.map((o) => {
                const selected = selections[c.mention]?.id === o.id
                return (
                  <button
                    key={String(o.id)}
                    type="button"
                    onClick={() => pick(c, o)}
                    className={[
                      'text-xs px-2 py-1 rounded-full border transition-colors',
                      selected
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted',
                    ].join(' ')}
                  >
                    {o.label}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
