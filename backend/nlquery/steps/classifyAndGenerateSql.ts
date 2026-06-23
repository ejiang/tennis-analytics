import { z } from 'zod'
import { getLlmClient } from '../llm/index.js'
import { SQL_SCHEMA_DOC, SQL_EXAMPLES } from '../schema/domain.js'
import { TEMPLATE_IDS, templateCatalogForPrompt, type TemplateId } from '../schema/templates.js'
import type { ResolvedEntity } from '../types.js'

const generationSchema = z.object({
  template_id: z.enum(TEMPLATE_IDS as [TemplateId, ...TemplateId[]]),
  sql: z.string(),
  summary: z.string(),
})

export type SqlGeneration = z.infer<typeof generationSchema>

export async function classifyAndGenerateSql(
  question: string,
  entities: ResolvedEntity[],
  priorError?: string
): Promise<SqlGeneration> {
  const llm = getLlmClient()

  const entitiesNote = entities.length
    ? `Resolved entities — use these exact ids in the SQL, do not look up by name string:\n` +
      entities.map((e) => `- "${e.mention}" -> ${e.type} id ${e.id} (${e.label})`).join('\n')
    : 'No specific players or tournaments were mentioned/resolved.'

  const retryNote = priorError
    ? `\nThe previous attempt's SQL failed with this error — fix it:\n${priorError}`
    : ''

  return llm.completeStructured({
    schemaName: 'sql_generation',
    schema: generationSchema,
    system: [
      'Generate a single read-only Postgres SELECT query that answers the question, and pick ' +
        'the UI template that best fits the answer shape.',
      '',
      SQL_SCHEMA_DOC,
      '',
      'Available templates:',
      templateCatalogForPrompt(),
      '',
      entitiesNote,
      '',
      'The SQL must be a single SELECT statement (no semicolons, no CTEs writing data, no DDL/DML), ' +
        'must alias its output columns exactly as the chosen template requires, and should include ' +
        'a reasonable LIMIT for list-shaped results. Always cast SUM()/COUNT() aggregates that feed ' +
        'a numeric template field to ::int (e.g. SUM(...)::int) — uncast aggregates come back as ' +
        'strings and will fail validation.',
      '',
      SQL_EXAMPLES,
      retryNote,
    ].join('\n'),
    prompt: question,
  })
}
