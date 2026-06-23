import { runReadOnlySql } from '../../db_pg.js'
import { guardSql, SqlGuardError } from '../sqlGuard.js'
import { TEMPLATE_REGISTRY, type TemplateId } from '../schema/templates.js'

export interface ExecutedResult {
  template: TemplateId
  rows: Record<string, unknown>[]
}

/** Throws on guard/DB failure so the caller can retry generation with the error. */
export async function executeSql(sql: string, templateId: TemplateId): Promise<ExecutedResult> {
  let safeSql: string
  try {
    safeSql = guardSql(sql)
  } catch (err) {
    if (err instanceof SqlGuardError) throw err
    throw new SqlGuardError((err as Error).message)
  }

  const rows = await runReadOnlySql(safeSql)

  const contract = TEMPLATE_REGISTRY[templateId].rowsSchema
  const parsed = contract.safeParse(rows)
  if (parsed.success) {
    return { template: templateId, rows: parsed.data as Record<string, unknown>[] }
  }

  // Row shape didn't match the chosen template's contract — degrade to the
  // generic table template instead of failing the whole query.
  const tableParsed = TEMPLATE_REGISTRY.table.rowsSchema.safeParse(rows)
  if (tableParsed.success) {
    return { template: 'table', rows: tableParsed.data as Record<string, unknown>[] }
  }

  throw new Error(`Query result did not match template "${templateId}" or fall back to a table`)
}
