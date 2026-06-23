import { db } from '../database.js'

let cachedYears = null
let cachedCountries = null

export default async function rankingsRoutes(fastify) {
  fastify.get('/rankings/years', async () => {
    if (!cachedYears) {
      const rows = await db.getRankingYears()
      cachedYears = rows.map((r) => r.year)
    }
    return cachedYears
  })

  fastify.get('/rankings/countries', async () => {
    if (!cachedCountries) {
      const rows = await db.getRankingCountries()
      cachedCountries = rows.map((r) => r.ioc)
    }
    return cachedCountries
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
    const prevYear = Math.floor(ranking_date / 10000) - 1
    const prevRow = await db.getLatestRankingDateForYear({
      year_start: prevYear * 10000 + 101,
      year_end:   prevYear * 10000 + 1231,
    })
    const prev_date = prevRow?.ranking_date ?? null
    const rankings = await db.getRankings({ ranking_date, prev_date, limit_n, offset, ioc })
    return { ranking_date, limit: limit_n, offset, rankings }
  })
}
