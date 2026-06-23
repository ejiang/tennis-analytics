export const DOMAIN_DESCRIPTION = `
This database covers men's professional (ATP) tennis, 1968 to present.

Tables:
- players (66,870 rows): player_id, name_first, name_last, hand (R/L/U),
  dob (YYYYMMDD), ioc (3-letter country code), height (cm), wikidata_id
- rankings (3.4M rows): ranking_date (YYYYMMDD, weekly), rank, player_id, points
- matches (986,677 rows): singles matches across all tiers.
  tourney_id, tourney_name, surface (Hard/Clay/Grass/Carpet),
  tourney_level (G=Grand Slam, M=Masters 1000, A=other tour, C=Challenger,
  S=Satellite/ITF, F=Tour Finals, D=Davis Cup, E=Exhibition),
  tourney_date (YYYYMMDD), round, score, minutes, best_of,
  match_type (main/futures/qual_chall/amateur),
  winner_id, winner_name, winner_rank, loser_id, loser_name, loser_rank
- matches_doubles (26,399 rows, 2000-2020 only): same shape as matches but
  winner1/winner2/loser1/loser2 instead of a single winner/loser

There is NO data on: prize money, coaching staff, equipment/sponsors, injuries,
shot-by-shot or point-by-point stats (serve speed, rally length, etc.), social
media, off-court life, or any sport other than ATP men's tennis (no WTA,
no juniors).
`.trim()

export const SQL_SCHEMA_DOC = `
Tables and columns available for SELECT (Postgres):

players(player_id int, name_first text, name_last text, hand text, dob int,
  ioc text, height int, wikidata_id text)

rankings(ranking_date int, rank int, player_id int, points int)

matches(tourney_id text, tourney_name text, surface text, tourney_level text,
  tourney_date int, round text, score text, minutes int, best_of int,
  match_type text, winner_id int, winner_name text, winner_rank int,
  loser_id int, loser_name text, loser_rank int)

matches_doubles(tourney_id text, tourney_name text, surface text,
  tourney_level text, tourney_date int, match_num int, round text, score text,
  minutes int, best_of int, winner1_id int, winner1_name text,
  winner1_rank int, winner2_id int, winner2_name text, winner2_rank int,
  loser1_id int, loser1_name text, loser1_rank int, loser2_id int,
  loser2_name text, loser2_rank int)

Join keys (no foreign key constraints exist in the DB — these are implicit,
join on them explicitly):
- rankings.player_id -> players.player_id
- matches.winner_id, matches.loser_id -> players.player_id
- matches_doubles.winner1_id, winner2_id, loser1_id, loser2_id -> players.player_id

Dates are integers in YYYYMMDD form, e.g. 20240115 (use BETWEEN with the
year's first/last date for a year range, e.g. BETWEEN 20240101 AND 20241231).

Enums:
- surface: 'Hard', 'Clay', 'Grass', 'Carpet'
- tourney_level: 'G' Grand Slam, 'M' Masters 1000, 'A' other tour, 'C' Challenger,
  'S' Satellite/ITF, 'F' Tour Finals, 'D' Davis Cup, 'E' Exhibition
- match_type: 'main', 'futures', 'qual_chall', 'amateur'
- round: 'R128', 'R64', 'R32', 'R16', 'QF', 'SF', 'F', 'RR' (round robin),
  'BR' (bronze medal match)
- players.hand: 'R', 'L', 'U' (unknown — not NULL)

Nullability:
- players.height, players.dob, players.wikidata_id can be NULL (unknown).
- matches(_doubles).winner*_rank / loser*_rank can be NULL — the player was
  unranked at match time (common in futures/qualifying/amateur-era matches).
  Don't assume rank columns are always present; handle NULL in WHERE/ORDER BY.
- matches(_doubles).minutes can be NULL (not recorded, common in older matches).
`.trim()

export const SQL_EXAMPLES = `
Example questions and the SQL + template they map to for this schema:

Q: "How many matches did Alcaraz win in 2024?" (resolved: player_id 207989)
-> template: single_value
SELECT 'Matches won by Carlos Alcaraz in 2024' AS label, COUNT(*)::text AS value
FROM matches
WHERE winner_id = 207989 AND match_type = 'main'
  AND tourney_date BETWEEN 20240101 AND 20241231

Q: "What's Djokovic's current ranking?" (resolved: player_id 104925)
-> template: player_card
SELECT p.player_id, p.name_first || ' ' || p.name_last AS name, p.ioc,
       r.rank, r.points, NULL::int AS wins, NULL::int AS losses
FROM players p
JOIN rankings r ON r.player_id = p.player_id
WHERE p.player_id = 104925
ORDER BY r.ranking_date DESC
LIMIT 1

Q: "Who was ranked #1 at the end of 2024 vs end of 2025?"
-> template: comparison_card (two single-row lookups via UNION ALL — each
   branch MUST be wrapped in parentheses since each has its own ORDER BY/LIMIT)
(SELECT p.player_id, p.name_first || ' ' || p.name_last AS name, p.ioc,
        r.rank, r.points, NULL::int AS wins, NULL::int AS losses, '2024' AS group_label
 FROM rankings r JOIN players p ON p.player_id = r.player_id
 WHERE r.ranking_date <= 20241231
 ORDER BY r.ranking_date DESC, r.rank ASC LIMIT 1)
UNION ALL
(SELECT p.player_id, p.name_first || ' ' || p.name_last AS name, p.ioc,
        r.rank, r.points, NULL::int AS wins, NULL::int AS losses, '2025' AS group_label
 FROM rankings r JOIN players p ON p.player_id = r.player_id
 WHERE r.ranking_date <= 20251231
 ORDER BY r.ranking_date DESC, r.rank ASC LIMIT 1)

Q: "Clay court Grand Slam finals in 2023"
-> template: table
SELECT tourney_name, tourney_date, winner_name, loser_name, score
FROM matches
WHERE surface = 'Clay' AND tourney_level = 'G' AND round = 'F'
  AND match_type = 'main' AND tourney_date BETWEEN 20230101 AND 20231231
ORDER BY tourney_date
LIMIT 50

Q: "Federer vs Nadal head to head" (resolved: player_id 103819 Federer, 104745 Nadal)
-> template: head_to_head
SELECT
  103819 AS player_a_id, 'Roger Federer' AS player_a_name,
  104745 AS player_b_id, 'Rafael Nadal' AS player_b_name,
  SUM(CASE WHEN winner_id = 103819 THEN 1 ELSE 0 END)::int AS wins_a,
  SUM(CASE WHEN winner_id = 104745 THEN 1 ELSE 0 END)::int AS wins_b,
  MAX(tourney_date) AS last_meeting_date,
  (SELECT surface FROM matches
   WHERE winner_id IN (103819, 104745) AND loser_id IN (103819, 104745) AND match_type = 'main'
   ORDER BY tourney_date DESC LIMIT 1) AS last_meeting_surface,
  (SELECT winner_name FROM matches
   WHERE winner_id IN (103819, 104745) AND loser_id IN (103819, 104745) AND match_type = 'main'
   ORDER BY tourney_date DESC LIMIT 1) AS last_meeting_winner_name
FROM matches
WHERE match_type = 'main'
  AND ((winner_id = 103819 AND loser_id = 104745) OR (winner_id = 104745 AND loser_id = 103819))

Q: "What was the score of the 2019 Wimbledon final?"
-> template: match_card
SELECT tourney_name, tourney_date, round, surface, winner_id, winner_name, loser_id, loser_name, score
FROM matches
WHERE tourney_name ILIKE '%wimbledon%' AND round = 'F'
  AND tourney_date BETWEEN 20190101 AND 20191231 AND match_type = 'main'
LIMIT 1

Q: "What's Djokovic's win percentage by surface?" (resolved: player_id 104925)
-> template: stat_breakdown
SELECT
  surface AS category,
  SUM(CASE WHEN winner_id = 104925 THEN 1 ELSE 0 END)::int AS wins,
  SUM(CASE WHEN loser_id = 104925 THEN 1 ELSE 0 END)::int AS losses
FROM matches
WHERE (winner_id = 104925 OR loser_id = 104925) AND match_type = 'main'
GROUP BY surface
ORDER BY surface

Q: "How has Novak Djokovic's ranking changed in 2023?" (resolved: player_id 104925)
-> template: trend_chart
SELECT ranking_date AS date, rank AS value
FROM rankings
WHERE player_id = 104925 AND ranking_date BETWEEN 20230101 AND 20231231
ORDER BY ranking_date
`.trim()
