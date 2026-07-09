export interface ResolvedEntity {
  mention: string
  type: 'player' | 'tournament'
  id: number | string
  label: string
}

export type TemplateId =
  | 'single_value'
  | 'player_card'
  | 'comparison_card'
  | 'head_to_head'
  | 'match_card'
  | 'stat_breakdown'
  | 'trend_chart'
  | 'table'

export interface EntityOption {
  id: number | string
  label: string
}

export type AskResult =
  | { status: 'out_of_scope'; reason: string }
  | { status: 'unsupported'; reason: string }
  | {
      status: 'needs_clarification'
      message: string
      candidates: { mention: string; type: 'player' | 'tournament'; options: EntityOption[] }[]
      autoResolved?: ResolvedEntity[]
    }
  | { status: 'error'; message: string }
  | { status: 'ok'; template: TemplateId; summary: string; rows: Record<string, unknown>[] }
