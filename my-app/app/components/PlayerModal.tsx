'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { API_URL } from '@/lib/api'

type Player = {
  player_id: number
  name_first: string
  name_last: string
  hand: string
  dob: number
  ioc: string
  height: number
  rank: number | null
  rank_points: number | null
  ranking_date: number | null
}

type Match = {
  tourney_name: string
  tourney_level: string
  tourney_date: number
  round: string
  score: string
  match_type: string
  winner_id: number
  winner_name: string
  loser_id: number
  loser_name: string
}

function age(dob: number) {
  const s = String(dob)
  const birth = new Date(
    parseInt(s.slice(0, 4)),
    parseInt(s.slice(4, 6)) - 1,
    parseInt(s.slice(6, 8))
  )
  return Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 3600 * 1000))
}

function formatDate(yyyymmdd: number) {
  const s = String(yyyymmdd)
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`
}

const HAND: Record<string, string> = { R: 'Right-handed', L: 'Left-handed', U: 'Unknown' }

const LEVEL: Record<string, string> = {
  G: 'Grand Slam', M: 'Masters', A: 'Tour', C: 'Challenger',
  S: 'Satellite', F: 'Finals', D: 'Davis Cup', E: 'Exhibition',
}

function MatchRow({ match, playerId }: { match: Match; playerId: number }) {
  const won = match.winner_id === playerId
  const opponent = won ? match.loser_name : match.winner_name
  return (
    <div className="flex items-center gap-3 py-2 border-b border-border last:border-0 text-sm">
      <span className={`w-6 text-center font-semibold shrink-0 ${won ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
        {won ? 'W' : 'L'}
      </span>
      <div className="flex-1 min-w-0">
        <div className="truncate font-medium">{opponent}</div>
        <div className="text-xs text-muted-foreground">
          {match.tourney_name} · {LEVEL[match.tourney_level] ?? match.tourney_level} · {match.round}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="tabular-nums">{match.score ?? '—'}</div>
        <div className="text-xs text-muted-foreground">{formatDate(match.tourney_date)}</div>
      </div>
    </div>
  )
}

function SkeletonLines({ n }: { n: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="h-4 bg-muted rounded" />
      ))}
    </div>
  )
}

export default function PlayerModal({
  playerId,
  displayName,
  rank,
}: {
  playerId: number
  displayName: string
  rank: number
}) {
  const [open, setOpen] = useState(false)
  const [player, setPlayer] = useState<Player | null>(null)
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(false)

  async function handleOpen() {
    setOpen(true)
    if (player) return
    setLoading(true)
    const [pRes, mRes] = await Promise.all([
      fetch(`${API_URL}/players/${playerId}`),
      fetch(`${API_URL}/players/${playerId}/matches?limit=8`),
    ])
    const [p, m] = await Promise.all([pRes.json(), mRes.json()])
    setPlayer(p)
    setMatches(m.matches ?? [])
    setLoading(false)
  }

  return (
    <>
      <button
        onClick={handleOpen}
        className="hover:text-blue-600 dark:hover:text-blue-400 text-left"
      >
        {displayName}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <span>{displayName}</span>
              <Badge variant="secondary">#{rank}</Badge>
            </DialogTitle>
          </DialogHeader>

          {loading || !player ? (
            <SkeletonLines n={6} />
          ) : (
            <div className="space-y-5">
              {/* Bio */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                <div className="text-muted-foreground">Country</div>
                <div>{player.ioc}</div>
                <div className="text-muted-foreground">Hand</div>
                <div>{HAND[player.hand] ?? player.hand}</div>
                <div className="text-muted-foreground">Height</div>
                <div>{player.height ? `${player.height} cm` : '—'}</div>
                <div className="text-muted-foreground">Age</div>
                <div>{player.dob ? age(player.dob) : '—'}</div>
                <div className="text-muted-foreground">Points</div>
                <div>{player.rank_points?.toLocaleString() ?? '—'}</div>
              </div>

              {/* Recent matches */}
              <div>
                <h3 className="text-sm font-semibold mb-2 text-muted-foreground uppercase tracking-wide">
                  Recent matches
                </h3>
                {matches.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No matches found.</p>
                ) : (
                  <div>
                    {matches.map((m, i) => (
                      <MatchRow key={i} match={m} playerId={playerId} />
                    ))}
                  </div>
                )}
              </div>

              <Link
                href={`/players/${playerId}`}
                className="block text-sm text-blue-600 dark:text-blue-400 hover:underline"
                onClick={() => setOpen(false)}
              >
                View full profile →
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
