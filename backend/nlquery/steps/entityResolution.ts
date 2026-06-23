import { z } from 'zod'
import { getLlmClient } from '../llm/index.js'
import { db } from '../../database.js'
import type { EntityOption, ResolvedEntity } from '../types.js'

const mentionsSchema = z.object({
  players: z.array(z.string()),
  tournaments: z.array(z.string()),
})

export interface AmbiguousEntity {
  mention: string
  type: 'player' | 'tournament'
  options: EntityOption[]
}

export interface EntityResolution {
  resolved: ResolvedEntity[]
  ambiguous: AmbiguousEntity[]
  unresolved: { mention: string; type: 'player' | 'tournament' }[]
}

async function extractMentions(question: string) {
  const llm = getLlmClient()
  return llm.completeStructured({
    schemaName: 'entity_mentions',
    schema: mentionsSchema,
    system:
      'Extract every player name and tournament name mentioned in the question, exactly as ' +
      'written (do not normalize spelling or expand nicknames). If none, return empty arrays.',
    prompt: question,
  })
}

function normalize(s: string) {
  return s.trim().toLowerCase()
}

export async function entityResolution(question: string): Promise<EntityResolution> {
  const { players, tournaments } = await extractMentions(question)

  const resolved: ResolvedEntity[] = []
  const ambiguous: AmbiguousEntity[] = []
  const unresolved: { mention: string; type: 'player' | 'tournament' }[] = []

  for (const mention of players) {
    const candidates = await db.searchPlayers({ q: mention, ioc: null, hand: null, limit_n: 5, offset: 0 })
    if (candidates.length === 0) {
      unresolved.push({ mention, type: 'player' })
      continue
    }
    const exact = candidates.filter(
      (c) => normalize(`${c.name_first} ${c.name_last}`) === normalize(mention)
    )
    const pick = exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null
    if (pick) {
      resolved.push({
        mention,
        type: 'player',
        id: pick.player_id,
        label: `${pick.name_first} ${pick.name_last}`,
      })
    } else {
      ambiguous.push({
        mention,
        type: 'player',
        options: candidates.map((c) => ({ id: c.player_id, label: `${c.name_first} ${c.name_last}` })),
      })
    }
  }

  for (const mention of tournaments) {
    const candidates = await db.searchTournaments({ q: mention, limit_n: 5 })
    if (candidates.length === 0) {
      unresolved.push({ mention, type: 'tournament' })
      continue
    }
    const exact = candidates.filter((c) => normalize(c.tourney_name) === normalize(mention))
    const pick = exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null
    if (pick) {
      resolved.push({ mention, type: 'tournament', id: pick.tourney_id, label: pick.tourney_name })
    } else {
      ambiguous.push({
        mention,
        type: 'tournament',
        options: candidates.map((c) => ({ id: c.tourney_id, label: c.tourney_name })),
      })
    }
  }

  return { resolved, ambiguous, unresolved }
}
