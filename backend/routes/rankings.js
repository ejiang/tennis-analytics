import { db } from '../database.js'

export default async function rankingsRoutes(fastify) {
  fastify.get('/rankings/years', async () => {
    const rows = await db.getRankingYears()
    return rows.map((r) => r.year)
  })

  fastify.get('/rankings/countries', async () => {
    const rows = await db.getRankingCountries()
    return rows.map((r) => r.ioc)
  })

  fastify.get('/rankings', async (req, reply) => {
    const limit_n = Math.min(parseInt(req.query.limit ?? 100), 500)
    const offset  = parseInt(req.query.offset ?? 0)

    let ranking_date
    if (req.query.date) {
      ranking_date = parseInt(req.query.date)
    } else if (req.query.year) {
      const year = parseInt(req.query.year)
      const row = await db.getLatestRankingDateForYear({
        year_start: year * 10000 + 101,
        year_end:   year * 10000 + 1231,
      })
      if (!row?.ranking_date) return reply.code(404).send({ error: 'No rankings found for that year' })
      ranking_date = row.ranking_date
    } else {
      const row = await db.getLatestRankingDate()
      ranking_date = row.ranking_date
    }

    const ioc = req.query.ioc?.toUpperCase().trim() || null
    const prevRow = await db.getPrevRankingDate({ ranking_date })
    const prev_date = prevRow?.ranking_date ?? null
    const rankings = await db.getRankings({ ranking_date, prev_date, limit_n, offset, ioc })
    return { ranking_date, limit: limit_n, offset, rankings }
  })
}
