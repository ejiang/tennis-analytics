import { scopeDetection } from './steps/scopeDetection.js'
import { entityResolution } from './steps/entityResolution.js'
import { coverageCheck } from './steps/coverageCheck.js'
import { classifyAndGenerateSql } from './steps/classifyAndGenerateSql.js'
import { executeSql } from './steps/executeSql.js'
import type { PipelineResult, ResolvedEntity } from './types.js'

const MAX_SQL_ATTEMPTS = 2

export async function runPipeline(question: string, preResolved: ResolvedEntity[] = []): Promise<PipelineResult> {
  const scope = await scopeDetection(question)
  console.log('[nlquery] scope', scope)
  if (!scope.in_scope) {
    return { status: 'out_of_scope', reason: scope.reason }
  }

  const entities = preResolved.length > 0
    ? { resolved: preResolved, ambiguous: [], unresolved: [] }
    : await entityResolution(question)
  console.log('[nlquery] entities', entities)
  if (entities.ambiguous.length > 0 || entities.unresolved.length > 0) {
    const candidates = [
      ...entities.ambiguous.map((a) => ({ mention: a.mention, type: a.type, options: a.options })),
      ...entities.unresolved.map((u) => ({ mention: u.mention, type: u.type, options: [] as import('./types.js').EntityOption[] })),
    ]
    return {
      status: 'needs_clarification',
      message: `Couldn't confidently resolve: ${candidates.map((c) => `"${c.mention}"`).join(', ')}`,
      candidates,
      autoResolved: entities.resolved,
    }
  }

  const coverage = await coverageCheck(question, entities.resolved)
  console.log('[nlquery] coverage', coverage)
  if (!coverage.supported) {
    return { status: 'unsupported', reason: coverage.reason }
  }

  let priorError: string | undefined
  for (let attempt = 1; attempt <= MAX_SQL_ATTEMPTS; attempt++) {
    const generation = await classifyAndGenerateSql(question, entities.resolved, priorError)
    console.log('[nlquery] generation attempt', attempt, generation)
    try {
      const executed = await executeSql(generation.sql, generation.template_id)
      return {
        status: 'ok',
        template: executed.template,
        summary: generation.summary,
        rows: executed.rows,
      }
    } catch (err) {
      priorError = (err as Error).message
      console.warn('[nlquery] execution failed, attempt', attempt, priorError)
    }
  }

  return { status: 'error', message: priorError ?? 'Failed to generate a valid query' }
}
