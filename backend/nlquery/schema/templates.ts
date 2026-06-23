import { z } from 'zod'

const playerRow = z.object({
  player_id: z.number(),
  name: z.string(),
  ioc: z.string().nullable().optional(),
  rank: z.number().nullable().optional(),
  points: z.number().nullable().optional(),
  wins: z.number().nullable().optional(),
  losses: z.number().nullable().optional(),
})

const comparisonRow = playerRow.extend({
  group_label: z.string(),
})

const headToHeadRow = z.object({
  player_a_id: z.number(),
  player_a_name: z.string(),
  player_b_id: z.number(),
  player_b_name: z.string(),
  wins_a: z.number(),
  wins_b: z.number(),
  last_meeting_date: z.number().nullable().optional(),
  last_meeting_surface: z.string().nullable().optional(),
  last_meeting_winner_name: z.string().nullable().optional(),
})

const matchCardRow = z.object({
  tourney_name: z.string(),
  tourney_date: z.number(),
  round: z.string(),
  surface: z.string().nullable().optional(),
  winner_id: z.number(),
  winner_name: z.string(),
  loser_id: z.number(),
  loser_name: z.string(),
  score: z.string().nullable().optional(),
})

const statBreakdownRow = z.object({
  category: z.string(),
  wins: z.number(),
  losses: z.number(),
})

const trendPointRow = z.object({
  date: z.number(),
  value: z.number(),
  series: z.string().nullable().optional(),
})

export const TEMPLATE_REGISTRY = {
  single_value: {
    description:
      'A single number/fact answer (counts, percentages, single stats). ' +
      'SQL must return exactly one row aliased as: label (text), value (text).',
    rowsSchema: z
      .array(z.object({ label: z.string(), value: z.string() }))
      .length(1),
  },
  player_card: {
    description:
      "One player's profile/stats snapshot. SQL must return exactly one row " +
      'aliased as: player_id, name, ioc, rank, points, wins, losses ' +
      '(nullable columns may be NULL if not applicable to the question).',
    rowsSchema: z.array(playerRow).length(1),
  },
  comparison_card: {
    description:
      'Side-by-side comparison of exactly two players (e.g. "best of 2024 vs ' +
      'best of 2025", "Sinner vs Alcaraz"). SQL must return exactly two rows ' +
      'aliased as: player_id, name, ioc, rank, points, wins, losses, ' +
      'group_label (text distinguishing the two rows, e.g. "2024" / "2025" ' +
      'or the player names).',
    rowsSchema: z.array(comparisonRow).length(2),
  },
  head_to_head: {
    description:
      'Overall record between two specific players (e.g. "Federer vs Nadal head ' +
      'to head"). SQL must return exactly one row aliased as: player_a_id, ' +
      'player_a_name, player_b_id, player_b_name, wins_a, wins_b, ' +
      'last_meeting_date, last_meeting_surface, last_meeting_winner_name ' +
      '(last_meeting_* may be NULL if they have never played).',
    rowsSchema: z.array(headToHeadRow).length(1),
  },
  match_card: {
    description:
      'Detail for one specific match (e.g. "what was the score of the 2019 ' +
      'Wimbledon final"). SQL must return exactly one row aliased as: ' +
      'tourney_name, tourney_date, round, surface, winner_id, winner_name, ' +
      'loser_id, loser_name, score.',
    rowsSchema: z.array(matchCardRow).length(1),
  },
  stat_breakdown: {
    description:
      "A player's win/loss record broken down by category (e.g. by surface, " +
      'tournament level, or year — "Djokovic\'s win percentage by surface"). ' +
      'SQL must return one row per category aliased as: category, wins, losses.',
    rowsSchema: z.array(statBreakdownRow).min(1).max(50),
  },
  trend_chart: {
    description:
      'A value changing over time (e.g. "how has Alcaraz\'s ranking changed in ' +
      '2024", "compare Sinner and Alcaraz\'s points trend this year"). SQL must ' +
      'return one row per data point aliased as: date, value, series (series is ' +
      'optional text distinguishing multiple lines, e.g. a player name — omit it ' +
      'or use the same value for every row for a single line). Needs at least 2 ' +
      'points. For long date ranges, aggregate to monthly/yearly granularity ' +
      'instead of returning every raw weekly row — cap at ~300 points.',
    rowsSchema: z.array(trendPointRow).min(2).max(300),
  },
  table: {
    description:
      'A list of results (matches, rankings, tournaments, etc.) that does not ' +
      'fit a single-player or comparison shape. SQL may alias columns freely; ' +
      'they will be rendered as table columns in the order selected.',
    rowsSchema: z.array(z.record(z.string(), z.unknown())).max(200),
  },
} as const

export type TemplateId = keyof typeof TEMPLATE_REGISTRY

export const TEMPLATE_IDS = Object.keys(TEMPLATE_REGISTRY) as TemplateId[]

export function templateCatalogForPrompt(): string {
  return TEMPLATE_IDS.map((id) => `- ${id}: ${TEMPLATE_REGISTRY[id].description}`).join('\n')
}
