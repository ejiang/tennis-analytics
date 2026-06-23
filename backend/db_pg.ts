import pg from 'pg'

const { Pool, types } = pg

// node-postgres returns BIGINT/NUMERIC as strings by default (to avoid silent
// precision loss on huge values) — but our SUM()/COUNT() aggregates are always
// small counts, and nlquery's row-contract validation (Zod z.number()) expects
// actual numbers. LLM-generated SQL can't be relied on to always cast ::int,
// so fix this at the driver level rather than per-query.
types.setTypeParser(20, (val) => parseInt(val, 10)) // int8/bigint
types.setTypeParser(1700, (val) => parseFloat(val)) // numeric

const pool = new Pool({ connectionString: process.env.DATABASE_URL })

// Separate pool for nlquery's LLM-generated SQL: bounded statement timeout so
// a slow/runaway generated query can't hang a connection indefinitely. See
// nlquery/sqlGuard.ts for the parser-based allowlist that runs before this.
const nlQueryPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  statement_timeout: 5000,
})

async function all<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const { rows } = await pool.query<T & pg.QueryResultRow>(sql, params)
  return rows
}

async function get<T>(sql: string, params: unknown[] = []): Promise<T | null> {
  const { rows } = await pool.query<T & pg.QueryResultRow>(sql, params)
  return rows[0] ?? null
}

export async function runReadOnlySql<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  const { rows } = await nlQueryPool.query<T & pg.QueryResultRow>(sql)
  return rows
}

export interface PlayerSearchRow {
  player_id: number
  name_first: string
  name_last: string
  hand: string | null
  ioc: string | null
  height: number | null
  rank: number | null
  points: number | null
  match_count: number
}

export interface PlayerRow {
  player_id: number
  name_first: string
  name_last: string
  hand: string | null
  dob: number | null
  ioc: string | null
  height: number | null
  wikidata_id: string | null
}

export interface PlayerRankRow {
  ranking_date: number
  rank: number
  player_id: number
  points: number | null
}

export interface MatchRow {
  tourney_id: string
  tourney_name: string
  surface: string | null
  tourney_level: string | null
  tourney_date: number
  round: string
  score: string | null
  minutes: number | null
  best_of: number
  match_type: string
  winner_id: number
  winner_name: string
  winner_rank: number | null
  loser_id: number
  loser_name: string
  loser_rank: number | null
}

export interface StatBySurfaceRow {
  surface: string
  wins: number
  losses: number
}

export interface StatByLevelRow {
  tourney_level: string
  wins: number
  losses: number
}

export interface RankingDateRow {
  ranking_date: number | null
}

export interface YearRow {
  year: number
}

export interface RankingRow {
  ranking_date: number
  rank: number
  player_id: number
  points: number | null
  name_first: string
  name_last: string
  ioc: string | null
  prev_rank: number | null
}

export interface CountryRow {
  ioc: string
}

export interface TournamentRow {
  tourney_id: string
  tourney_name: string
}

export interface DoublesMatchRow {
  tourney_id: string
  tourney_name: string
  surface: string | null
  tourney_level: string | null
  tourney_date: number
  match_num: number
  round: string
  score: string | null
  minutes: number | null
  best_of: number
  winner1_id: number
  winner1_name: string
  winner1_rank: number | null
  winner2_id: number
  winner2_name: string
  winner2_rank: number | null
  loser1_id: number
  loser1_name: string
  loser1_rank: number | null
  loser2_id: number
  loser2_name: string
  loser2_rank: number | null
}

export const db = {
  searchPlayers({ q, ioc, hand, limit_n, offset }: { q: string; ioc: string | null; hand: string | null; limit_n: number; offset: number }) {
    const conditions: string[] = []
    const params: unknown[] = []
    let i = 1

    if (q) {
      conditions.push(`p.name_first || ' ' || p.name_last ILIKE '%' || $${i++} || '%'`)
      params.push(q)
    }
    if (ioc) {
      conditions.push(`p.ioc = $${i++}`)
      params.push(ioc)
    }
    if (hand) {
      conditions.push(`p.hand = $${i++}`)
      params.push(hand)
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    params.push(limit_n, offset)

    return all<PlayerSearchRow>(`
      SELECT p.player_id, p.name_first, p.name_last, p.hand, p.ioc, p.height,
             r.rank, r.points,
             (SELECT COUNT(*)::int FROM matches WHERE winner_id = p.player_id OR loser_id = p.player_id) AS match_count
      FROM players p
      LEFT JOIN (
        SELECT player_id, rank, points FROM rankings
        WHERE ranking_date = (SELECT MAX(ranking_date) FROM rankings)
      ) r ON p.player_id = r.player_id
      ${where}
      ORDER BY
        CASE WHEN r.rank IS NULL THEN 1 ELSE 0 END,
        r.rank ASC,
        p.name_last ASC,
        p.name_first ASC
      LIMIT $${i++} OFFSET $${i++}
    `, params)
  },

  getPlayer({ id }: { id: number }) {
    return get<PlayerRow>(`
      SELECT player_id, name_first, name_last, hand, dob, ioc, height, wikidata_id
      FROM players
      WHERE player_id = $1
    `, [id])
  },

  getPlayerRank({ id }: { id: number }) {
    return get<PlayerRankRow>(`
      SELECT ranking_date, rank, player_id, points
      FROM rankings
      WHERE player_id = $1
      ORDER BY ranking_date DESC
      LIMIT 1
    `, [id])
  },

  getPlayerMatches({ id, surface, match_type, year_start, year_end, limit_n, offset }: {
    id: number
    surface: string | null
    match_type: string | null
    year_start: number | null
    year_end: number | null
    limit_n: number
    offset: number
  }) {
    return all<MatchRow>(`
      SELECT
        tourney_id, tourney_name, surface, tourney_level, tourney_date,
        round, score, minutes, best_of, match_type,
        winner_id, winner_name, winner_rank,
        loser_id, loser_name, loser_rank
      FROM matches
      WHERE (winner_id = $1 OR loser_id = $1)
        AND ($2::text    IS NULL OR surface    = $2)
        AND ($3::text    IS NULL OR match_type = $3)
        AND ($4::integer IS NULL OR tourney_date BETWEEN $4 AND $5)
      ORDER BY tourney_date DESC, match_num DESC
      LIMIT $6 OFFSET $7
    `, [id, surface, match_type, year_start, year_end, limit_n, offset])
  },

  getPlayerStatsBySurface({ id }: { id: number }) {
    return all<StatBySurfaceRow>(`
      SELECT
        surface,
        SUM(CASE WHEN winner_id = $1 THEN 1 ELSE 0 END)::int AS wins,
        SUM(CASE WHEN loser_id  = $1 THEN 1 ELSE 0 END)::int AS losses
      FROM matches
      WHERE (winner_id = $1 OR loser_id = $1)
        AND match_type = 'main'
      GROUP BY surface
      ORDER BY surface
    `, [id])
  },

  getPlayerStatsByLevel({ id }: { id: number }) {
    return all<StatByLevelRow>(`
      SELECT
        tourney_level,
        SUM(CASE WHEN winner_id = $1 THEN 1 ELSE 0 END)::int AS wins,
        SUM(CASE WHEN loser_id  = $1 THEN 1 ELSE 0 END)::int AS losses
      FROM matches
      WHERE (winner_id = $1 OR loser_id = $1)
        AND match_type = 'main'
      GROUP BY tourney_level
      ORDER BY tourney_level
    `, [id])
  },

  getLatestRankingDate() {
    return get<RankingDateRow>(`SELECT MAX(ranking_date) AS ranking_date FROM rankings`)
  },

  getLatestRankingDateForYear({ year_start, year_end }: { year_start: number; year_end: number }) {
    return get<RankingDateRow>(`
      SELECT MAX(ranking_date) AS ranking_date
      FROM rankings
      WHERE ranking_date >= $1 AND ranking_date <= $2
    `, [year_start, year_end])
  },

  getRankingYears() {
    return all<YearRow>(`
      SELECT DISTINCT (ranking_date / 10000) AS year
      FROM rankings
      ORDER BY year DESC
    `)
  },

  getPrevRankingDate({ ranking_date }: { ranking_date: number }) {
    return get<RankingDateRow>(`
      SELECT MAX(ranking_date) AS ranking_date
      FROM rankings
      WHERE ranking_date < $1
    `, [ranking_date])
  },

  getRankings({ ranking_date, prev_date, limit_n, offset, ioc }: {
    ranking_date: number
    prev_date: number | null
    limit_n: number
    offset: number
    ioc: string | null
  }) {
    return all<RankingRow>(`
      SELECT r.ranking_date, r.rank, r.player_id, r.points,
             p.name_first, p.name_last, p.ioc,
             prev.rank AS prev_rank
      FROM rankings r
      LEFT JOIN players p ON r.player_id = p.player_id
      LEFT JOIN rankings prev ON prev.player_id = r.player_id
        AND prev.ranking_date = $2
      WHERE r.ranking_date = $1
        AND ($3::text IS NULL OR p.ioc = $3)
      ORDER BY r.rank
      LIMIT $4 OFFSET $5
    `, [ranking_date, prev_date, ioc, limit_n, offset])
  },

  getRankingCountries() {
    return all<CountryRow>(`
      SELECT DISTINCT ioc
      FROM players
      WHERE ioc IS NOT NULL
      ORDER BY ioc
    `)
  },

  searchDoubles({ surface, tourney_level, round, year_start, year_end, limit_n, offset }: {
    surface: string | null
    tourney_level: string | null
    round: string | null
    year_start: number | null
    year_end: number | null
    limit_n: number
    offset: number
  }) {
    return all<DoublesMatchRow>(`
      SELECT tourney_id, tourney_name, surface, tourney_level, tourney_date,
        match_num, round, score, minutes, best_of,
        winner1_id, winner1_name, winner1_rank,
        winner2_id, winner2_name, winner2_rank,
        loser1_id, loser1_name, loser1_rank,
        loser2_id, loser2_name, loser2_rank
      FROM matches_doubles
      WHERE ($1::text    IS NULL OR surface       = $1)
        AND ($2::text    IS NULL OR tourney_level  = $2)
        AND ($3::text    IS NULL OR round          = $3)
        AND ($4::integer IS NULL OR tourney_date BETWEEN $4 AND $5)
      ORDER BY tourney_date DESC, tourney_id, match_num
      LIMIT $6 OFFSET $7
    `, [surface, tourney_level, round, year_start, year_end, limit_n, offset])
  },

  searchMatches({ surface, tourney_level, match_type, round, year_start, year_end, player_a, player_b, tourney_id, limit_n, offset }: {
    surface: string | null
    tourney_level: string | null
    match_type: string | null
    round: string | null
    year_start: number | null
    year_end: number | null
    player_a: number | null
    player_b: number | null
    tourney_id: string | null
    limit_n: number
    offset: number
  }) {
    return all<MatchRow>(`
      SELECT
        tourney_id, tourney_name, surface, tourney_level, tourney_date,
        round, score, minutes, best_of, match_type,
        winner_id, winner_name, winner_rank,
        loser_id, loser_name, loser_rank
      FROM matches
      WHERE ($1::text    IS NULL OR surface       = $1)
        AND ($2::text    IS NULL OR tourney_level  = $2)
        AND ($3::text    IS NULL OR match_type     = $3)
        AND ($4::text    IS NULL OR round          = $4)
        AND ($5::integer IS NULL OR tourney_date BETWEEN $5 AND $6)
        AND ($7::integer IS NULL OR winner_id = $7 OR loser_id = $7)
        AND ($8::integer IS NULL OR winner_id = $8 OR loser_id = $8)
        AND ($9::text    IS NULL OR tourney_id    = $9)
      ORDER BY tourney_date DESC, tourney_id, match_num
      LIMIT $10 OFFSET $11
    `, [surface, tourney_level, match_type, round, year_start, year_end, player_a, player_b, tourney_id, limit_n, offset])
  },

  getTournaments({ year_start, year_end }: { year_start: number; year_end: number }) {
    return all<TournamentRow>(`
      SELECT DISTINCT ON (tourney_id) tourney_id, tourney_name
      FROM matches
      WHERE tourney_date >= $1 AND tourney_date <= $2
        AND match_type = 'main'
      ORDER BY tourney_id, tourney_date
    `, [year_start, year_end])
  },

  searchTournaments({ q, limit_n }: { q: string; limit_n: number }) {
    return all<TournamentRow>(`
      SELECT DISTINCT ON (tourney_id) tourney_id, tourney_name
      FROM matches
      WHERE tourney_name ILIKE '%' || $1 || '%'
      ORDER BY tourney_id, tourney_date DESC
      LIMIT $2
    `, [q, limit_n])
  },
}
