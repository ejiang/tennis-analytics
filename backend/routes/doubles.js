import { db } from '../database.js'

const VALID_SURFACES = new Set(['Hard', 'Clay', 'Grass', 'Carpet'])
const VALID_LEVELS   = new Set(['G', 'M', 'A', 'C', 'S', 'F', 'D', 'E'])
const VALID_ROUNDS   = new Set(['F', 'SF', 'QF', 'R16', 'R32', 'R64', 'R128', 'RR', 'BR'])

export default async function doublesRoutes(fastify) {
  fastify.get('/doubles', async (req, reply) => {
    const { surface, tourney_level, year, round } = req.query
    const limit_n = Math.min(parseInt(req.query.limit ?? 50), 200)
    const offset  = parseInt(req.query.offset ?? 0)

    if (surface       && !VALID_SURFACES.has(surface))      return reply.code(400).send({ error: 'Invalid surface' })
    if (tourney_level && !VALID_LEVELS.has(tourney_level))  return reply.code(400).send({ error: 'Invalid tourney_level' })
    if (round         && !VALID_ROUNDS.has(round))          return reply.code(400).send({ error: 'Invalid round' })

    const year_start = year ? parseInt(year) * 10000 + 101  : null
    const year_end   = year ? parseInt(year) * 10000 + 1231 : null

    const matches = await db.searchDoubles({
      surface:       surface       ?? null,
      tourney_level: tourney_level ?? null,
      round:         round         ?? null,
      year_start,
      year_end,
      limit_n,
      offset,
    })
    return { limit: limit_n, offset, matches }
  })
}
