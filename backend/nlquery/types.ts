import type { TemplateId } from './schema/templates.js'

export interface OutOfScopeResult {
  status: 'out_of_scope'
  reason: string
}

export interface UnsupportedResult {
  status: 'unsupported'
  reason: string
}

export interface EntityOption {
  id: number | string
  label: string
}

export interface NeedsClarificationResult {
  status: 'needs_clarification'
  message: string
  candidates: { mention: string; type: 'player' | 'tournament'; options: EntityOption[] }[]
  autoResolved: ResolvedEntity[]
}

export interface ErrorResult {
  status: 'error'
  message: string
}

export interface OkResult {
  status: 'ok'
  template: TemplateId
  summary: string
  rows: Record<string, unknown>[]
}

export type PipelineResult =
  | OutOfScopeResult
  | UnsupportedResult
  | NeedsClarificationResult
  | ErrorResult
  | OkResult

export interface ResolvedEntity {
  mention: string
  type: 'player' | 'tournament'
  id: number | string
  label: string
}
