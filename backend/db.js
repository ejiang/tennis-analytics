import Database from 'better-sqlite3'
import { compile, CompileOptions } from 'prql-js'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = path.join(__dirname, '../tennis_atp/tennis_atp.db')

const dbConn = new Database(DB_PATH, { readonly: true })
dbConn.pragma('journal_mode = WAL')

// Compile PRQL to SQLite SQL at startup
function prql(query) {
  const opts = new CompileOptions()
  opts.target = 'sql.sqlite'
  opts.signature_comment = false
  return compile(query, opts)
}

// Tag function for IDE SQL highlighting — no-op at runtime
const sql = String.raw

export const stmt = {
  // --- Players ---

  getPlayer: dbConn.prepare(prql(`
    from players
    filter player_id == $id
    select {player_id, name_first, name_last, hand, dob, ioc, height, wikidata_id}
  `)),

  getPlayerRank: dbConn.prepare(sql`
    SELECT ranking_date, rank, player_id, points
    FROM rankings
    WHERE player_id = $id
    ORDER BY ranking_date DESC
    LIMIT 1
  `),

  getPlayerMatches: dbConn.prepare(sql`
    SELECT
      tourney_id, tourney_name, surface, tourney_level, tourney_date,
      round, score, minutes, best_of, match_type,
      winner_id, winner_name, winner_rank,
      loser_id, loser_name, loser_rank
    FROM matches
    WHERE (winner_id = $id OR loser_id = $id)
      AND ($surface    IS NULL OR surface       = $surface)
      AND ($match_type IS NULL OR match_type    = $match_type)
      AND ($year_start IS NULL OR tourney_date BETWEEN $year_start AND $year_end)
    ORDER BY tourney_date DESC, match_num DESC
    LIMIT $limit_n OFFSET $offset
  `),

  getPlayerStatsBySurface: dbConn.prepare(sql`
    SELECT
      surface,
      SUM(CASE WHEN winner_id = $id THEN 1 ELSE 0 END) AS wins,
      SUM(CASE WHEN loser_id  = $id THEN 1 ELSE 0 END) AS losses
    FROM matches
    WHERE (winner_id = $id OR loser_id = $id)
      AND match_type = 'main'
    GROUP BY surface
    ORDER BY surface
  `),

  getPlayerStatsByLevel: dbConn.prepare(sql`
    SELECT
      tourney_level,
      SUM(CASE WHEN winner_id = $id THEN 1 ELSE 0 END) AS wins,
      SUM(CASE WHEN loser_id  = $id THEN 1 ELSE 0 END) AS losses
    FROM matches
    WHERE (winner_id = $id OR loser_id = $id)
      AND match_type = 'main'
    GROUP BY tourney_level
    ORDER BY tourney_level
  `),

  searchPlayers: dbConn.prepare(sql`
    SELECT p.player_id, p.name_first, p.name_last, p.hand, p.ioc, p.height,
           r.rank, r.points
    FROM players p
    LEFT JOIN (
      SELECT player_id, rank, points FROM rankings
      WHERE ranking_date = (SELECT MAX(ranking_date) FROM rankings)
    ) r ON p.player_id = r.player_id
    WHERE ($q = '' OR p.name_first || ' ' || p.name_last LIKE '%' || $q || '%')
      AND ($ioc  IS NULL OR p.ioc  = $ioc)
      AND ($hand IS NULL OR p.hand = $hand)
    ORDER BY
      CASE WHEN r.rank IS NULL THEN 1 ELSE 0 END,
      r.rank ASC,
      p.name_last ASC,
      p.name_first ASC
    LIMIT $limit_n OFFSET $offset
  `),

  // --- Rankings ---
  // Written in plain SQL: 'rank' is a reserved PRQL window function

  getLatestRankingDate: dbConn.prepare(sql`
    SELECT MAX(ranking_date) AS ranking_date FROM rankings
  `),

  getLatestRankingDateForYear: dbConn.prepare(sql`
    SELECT MAX(ranking_date) AS ranking_date
    FROM rankings
    WHERE ranking_date >= $year_start AND ranking_date <= $year_end
  `),

  getRankingYears: dbConn.prepare(sql`
    SELECT DISTINCT CAST(ranking_date / 10000 AS INTEGER) AS year
    FROM rankings
    ORDER BY year DESC
  `),

  getPrevRankingDate: dbConn.prepare(sql`
    SELECT MAX(ranking_date) AS ranking_date
    FROM rankings
    WHERE ranking_date < $ranking_date
  `),

  getRankings: dbConn.prepare(sql`
    SELECT r.ranking_date, r.rank, r.player_id, r.points,
           p.name_first, p.name_last, p.ioc,
           prev.rank AS prev_rank
    FROM rankings r
    LEFT JOIN players p ON r.player_id = p.player_id
    LEFT JOIN rankings prev ON prev.player_id = r.player_id
      AND prev.ranking_date = $prev_date
    WHERE r.ranking_date = $ranking_date
      AND ($ioc IS NULL OR p.ioc = $ioc)
    ORDER BY r.rank
    LIMIT $limit_n OFFSET $offset
  `),

  getRankingCountries: dbConn.prepare(sql`
    SELECT DISTINCT p.ioc
    FROM rankings r
    JOIN players p ON r.player_id = p.player_id
    WHERE p.ioc IS NOT NULL
    ORDER BY p.ioc
  `),

  // --- Doubles search ---

  searchDoubles: dbConn.prepare(sql`
    SELECT tourney_id, tourney_name, surface, tourney_level, tourney_date,
      match_num, round, score, minutes, best_of,
      winner1_id, winner1_name, winner1_rank,
      winner2_id, winner2_name, winner2_rank,
      loser1_id, loser1_name, loser1_rank,
      loser2_id, loser2_name, loser2_rank
    FROM matches_doubles
    WHERE ($surface      IS NULL OR surface       = $surface)
      AND ($tourney_level IS NULL OR tourney_level = $tourney_level)
      AND ($round         IS NULL OR round         = $round)
      AND ($year_start    IS NULL OR tourney_date BETWEEN $year_start AND $year_end)
    ORDER BY tourney_date DESC, tourney_id, match_num
    LIMIT $limit_n OFFSET $offset
  `),

  // --- Match search ---
  // Optional filters passed as NULL to skip them

  searchMatches: dbConn.prepare(sql`
    SELECT
      tourney_id, tourney_name, surface, tourney_level, tourney_date,
      round, score, minutes, best_of, match_type,
      winner_id, winner_name, winner_rank,
      loser_id, loser_name, loser_rank
    FROM matches
    WHERE
      ($surface      IS NULL OR surface       = $surface)
      AND ($tourney_level IS NULL OR tourney_level = $tourney_level)
      AND ($match_type   IS NULL OR match_type    = $match_type)
      AND ($round        IS NULL OR round         = $round)
      AND ($year_start   IS NULL OR tourney_date BETWEEN $year_start AND $year_end)
      AND ($player_a IS NULL OR winner_id = $player_a OR loser_id = $player_a)
      AND ($player_b IS NULL OR winner_id = $player_b OR loser_id = $player_b)
      AND ($tourney_id IS NULL OR tourney_id = $tourney_id)
    ORDER BY tourney_date DESC, tourney_id, match_num
    LIMIT $limit_n OFFSET $offset
  `),

  getTournaments: dbConn.prepare(sql`
    SELECT tourney_id, tourney_name
    FROM matches
    WHERE tourney_date >= $year_start AND tourney_date <= $year_end
      AND match_type = 'main'
    GROUP BY tourney_id
    ORDER BY MIN(tourney_date)
  `),
}

// Async API — same interface as db_pg.js
export const db = {
  searchPlayers:           (p) => Promise.resolve(stmt.searchPlayers.all(p)),
  getPlayer:               (p) => Promise.resolve(stmt.getPlayer.get(p) ?? null),
  getPlayerRank:           (p) => Promise.resolve(stmt.getPlayerRank.get(p) ?? null),
  getPlayerMatches:        (p) => Promise.resolve(stmt.getPlayerMatches.all(p)),
  getPlayerStatsBySurface: (p) => Promise.resolve(stmt.getPlayerStatsBySurface.all(p)),
  getPlayerStatsByLevel:   (p) => Promise.resolve(stmt.getPlayerStatsByLevel.all(p)),
  getLatestRankingDate:    ()  => Promise.resolve(stmt.getLatestRankingDate.get()),
  getLatestRankingDateForYear: (p) => Promise.resolve(stmt.getLatestRankingDateForYear.get(p) ?? null),
  getRankingYears:         ()  => Promise.resolve(stmt.getRankingYears.all()),
  getPrevRankingDate:      (p) => Promise.resolve(stmt.getPrevRankingDate.get(p) ?? null),
  getRankings:             (p) => Promise.resolve(stmt.getRankings.all(p)),
  getRankingCountries:     ()  => Promise.resolve(stmt.getRankingCountries.all()),
  searchMatches:           (p) => Promise.resolve(stmt.searchMatches.all(p)),
  searchDoubles:           (p) => Promise.resolve(stmt.searchDoubles.all(p)),
  getTournaments:          (p) => Promise.resolve(stmt.getTournaments.all(p)),
}
