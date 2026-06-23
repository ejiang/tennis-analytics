import { Badge } from '@/components/ui/badge'
import InfoMessage from './templates/InfoMessage'
import SingleValue from './templates/SingleValue'
import PlayerCard, { type PlayerRow } from './templates/PlayerCard'
import ComparisonCard from './templates/ComparisonCard'
import HeadToHead, { type HeadToHeadRow } from './templates/HeadToHead'
import MatchCard, { type MatchCardRow } from './templates/MatchCard'
import StatBreakdown, { type StatBreakdownRow } from './templates/StatBreakdown'
import TrendChart, { type TrendPointRow } from './templates/TrendChart'
import ResultTable from './templates/ResultTable'
import type { AskResult } from './types'

export default function ResultView({ result }: { result: AskResult }) {
  switch (result.status) {
    case 'out_of_scope':
      return <InfoMessage status={result.status} message={result.reason} />
    case 'unsupported':
      return <InfoMessage status={result.status} message={result.reason} />
    case 'error':
      return <InfoMessage status={result.status} message={result.message} />
    case 'needs_clarification':
      return (
        <div className="space-y-3">
          <InfoMessage status={result.status} message={result.message} />
          {result.candidates.map((c) => (
            <div key={c.mention} className="text-sm">
              <span className="text-muted-foreground">&ldquo;{c.mention}&rdquo; could be: </span>
              {c.options.length === 0 ? (
                <span className="text-muted-foreground">no matches found</span>
              ) : (
                c.options.map((o) => (
                  <Badge key={o.id} variant="outline" className="mr-1">
                    {o.label}
                  </Badge>
                ))
              )}
            </div>
          ))}
        </div>
      )
    case 'ok': {
      switch (result.template) {
        case 'single_value':
          return <SingleValue rows={result.rows} />
        case 'player_card':
          return <PlayerCard rows={result.rows as unknown as PlayerRow[]} />
        case 'comparison_card':
          return <ComparisonCard rows={result.rows as unknown as PlayerRow[]} />
        case 'head_to_head':
          return <HeadToHead rows={result.rows as unknown as HeadToHeadRow[]} />
        case 'match_card':
          return <MatchCard rows={result.rows as unknown as MatchCardRow[]} />
        case 'stat_breakdown':
          return <StatBreakdown rows={result.rows as unknown as StatBreakdownRow[]} />
        case 'trend_chart':
          return <TrendChart rows={result.rows as unknown as TrendPointRow[]} />
        case 'table':
        default:
          return <ResultTable rows={result.rows} />
      }
    }
    default:
      return null
  }
}
