import { db } from '../database.js'

const VALID_SURFACES = new Set(['Hard', 'Clay', 'Grass', 'Carpet'])
const VALID_TYPES    = new Set(['main', 'futures', 'qual_chall', 'amateur'])
const VALID_HANDS    = new Set(['R', 'L'])

export default async function playersRoutes(fastify) {
  fastify.get('/players', async (req, reply) => {
    const limit_n = Math.min(parseInt(req.query.limit ?? 20), 100)
    const offset  = parseInt(req.query.offset ?? 0)
    const q    = (req.query.q ?? '').trim()
    const ioc  = req.query.ioc?.toUpperCase().trim() || null
    const hand = req.query.hand || null

    if (hand && !VALID_HANDS.has(hand))
      return reply.code(400).send({ error: 'Invalid hand. Must be R or L' })

    const players = await db.searchPlayers({ q, ioc, hand, limit_n, offset })
    return { q, ioc, hand, limit: limit_n, offset, players }
  })

  fastify.get('/players/:id', async (req, reply) => {
    const id = parseInt(req.params.id)
    const player = await db.getPlayer({ id })
    if (!player) return reply.code(404).send({ error: 'Player not found' })

    const rankRow = await db.getPlayerRank({ id })
    return { ...player, rank: rankRow?.rank ?? null, rank_points: rankRow?.points ?? null, ranking_date: rankRow?.ranking_date ?? null }
  })

  fastify.get('/players/:id/stats', async (req, reply) => {
    const id = parseInt(req.params.id)
    const player = await db.getPlayer({ id })
    if (!player) return reply.code(404).send({ error: 'Player not found' })

    const [bySurface, byLevel] = await Promise.all([
      db.getPlayerStatsBySurface({ id }),
      db.getPlayerStatsByLevel({ id }),
    ])

    const overall = bySurface.reduce(
      (acc, r) => ({ wins: acc.wins + r.wins, losses: acc.losses + r.losses }),
      { wins: 0, losses: 0 }
    )

    return { overall, by_surface: bySurface, by_level: byLevel }
  })

  fastify.get('/players/:id/matches', async (req, reply) => {
    const id      = parseInt(req.params.id)
    const limit_n = Math.min(parseInt(req.query.limit ?? 20), 100)
    const offset  = parseInt(req.query.offset ?? 0)
    const { surface, match_type, year } = req.query

    if (surface    && !VALID_SURFACES.has(surface))    return reply.code(400).send({ error: 'Invalid surface' })
    if (match_type && !VALID_TYPES.has(match_type))    return reply.code(400).send({ error: 'Invalid match_type' })

    const player = await db.getPlayer({ id })
    if (!player) return reply.code(404).send({ error: 'Player not found' })

    const year_start = year ? parseInt(year) * 10000 + 101  : null
    const year_end   = year ? parseInt(year) * 10000 + 1231 : null

    const matches = await db.getPlayerMatches({
      id,
      surface:    surface    ?? null,
      match_type: match_type ?? null,
      year_start,
      year_end,
      limit_n,
      offset,
    })
    return { player_id: id, limit: limit_n, offset, matches }
  })
}
