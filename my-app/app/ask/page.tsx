'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { API_URL } from '@/lib/api'
import ResultView from './ResultView'
import type { AskResult, ResolvedEntity } from './types'

const EXAMPLES = [
  'How many matches did Alcaraz win in 2021?',
  'Who was ranked #1 at the end of 2024 vs end of 2025?',
  'Clay court Grand Slam finals in 2023',
  'Tien vs Medvedev head to head',
  "What's Djokovic's win percentage by surface?",
  "How has Novak Djokovic's ranking changed in 2023?",
]

export default function AskPage() {
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AskResult | null>(null)

  async function ask(q: string, resolutions?: ResolvedEntity[]) {
    if (!q.trim() || loading) return
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch(`${API_URL}/nlquery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, ...(resolutions ? { resolutions } : {}) }),
      })
      const data = await res.json()
      setResult(data)
    } catch {
      setResult({ status: 'error', message: 'Could not reach the server.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold">Ask</h1>
      <p className="text-sm text-muted-foreground">
        Ask a question about ATP players, rankings, or matches.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          ask(question)
        }}
        className="space-y-2"
      >
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. Who was ranked #1 at the end of 2024 vs end of 2025?"
          rows={3}
          className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button type="submit" disabled={loading || !question.trim()}>
          {loading ? 'Thinking…' : 'Ask'}
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => {
              setQuestion(ex)
              ask(ex)
            }}
            className="text-xs px-2 py-1 rounded-full border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            {ex}
          </button>
        ))}
      </div>

      {result && <ResultView result={result} onClarify={(resolutions) => ask(question, resolutions)} />}
    </div>
  )
}
