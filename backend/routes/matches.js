import { db } from '../database.js'

const VALID_SURFACES = new Set(['Hard', 'Clay', 'Grass', 'Carpet'])
const VALID_LEVELS   = new Set(['G', 'M', 'A', 'C', 'S', 'F', 'D', 'E'])
const VALID_TYPES    = new Set(['main', 'futures', 'qual_chall', 'amateur'])
const VALID_ROUNDS   = new Set(['F', 'SF', 'QF', 'R16', 'R32', 'R64', 'R128', 'RR', 'BR'])

export default async function matchesRoutes(fastify) {
  fastify.get('/matches/tournaments', async (req, reply) => {
    const { year } = req.query
    if (!year) return reply.code(400).send({ error: 'year is required' })
    const year_start = parseInt(year) * 10000 + 101
    const year_end   = parseInt(year) * 10000 + 1231
    return db.getTournaments({ year_start, year_end })
  })

  fastify.get('/matches', async (req, reply) => {
    const { surface, tourney_level, match_type, year, round, tourney_id } = req.query
    const player_a = req.query.player_a ? parseInt(req.query.player_a) : null
    const player_b = req.query.player_b ? parseInt(req.query.player_b) : null
    const limit_n  = Math.min(parseInt(req.query.limit ?? 50), 200)
    const offset   = parseInt(req.query.offset ?? 0)

    if (surface       && !VALID_SURFACES.has(surface))       return reply.code(400).send({ error: `Invalid surface` })
    if (tourney_level && !VALID_LEVELS.has(tourney_level))   return reply.code(400).send({ error: `Invalid tourney_level` })
    if (match_type    && !VALID_TYPES.has(match_type))       return reply.code(400).send({ error: `Invalid match_type` })
    if (round         && !VALID_ROUNDS.has(round))           return reply.code(400).send({ error: `Invalid round` })

    const year_start = year ? parseInt(year) * 10000 + 101  : null
    const year_end   = year ? parseInt(year) * 10000 + 1231 : null

    const matches = await db.searchMatches({
      surface:       surface       ?? null,
      tourney_level: tourney_level ?? null,
      match_type:    match_type    ?? null,
      round:         round         ?? null,
      year_start,
      year_end,
      player_a,
      player_b,
      tourney_id:    tourney_id    ?? null,
      limit_n,
      offset,
    })
    return { limit: limit_n, offset, matches }
  })
}
