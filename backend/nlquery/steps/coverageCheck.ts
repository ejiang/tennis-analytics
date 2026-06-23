import { z } from 'zod'
import { getLlmClient } from '../llm/index.js'
import { SQL_SCHEMA_DOC } from '../schema/domain.js'
import type { ResolvedEntity } from '../types.js'

const coverageSchema = z.object({
  supported: z.boolean(),
  reason: z.string(),
})

export async function coverageCheck(question: string, entities: ResolvedEntity[]) {
  const llm = getLlmClient()
  const entitiesNote = entities.length
    ? `Resolved entities mentioned in the question: ${entities.map((e) => `${e.label} (${e.type})`).join(', ')}.`
    : 'No specific players or tournaments were mentioned.'

  return llm.completeStructured({
    schemaName: 'coverage_check',
    schema: coverageSchema,
    system: [
      'A question has already been confirmed to be on-topic for ATP tennis. Now decide whether ' +
        'it can actually be answered from this exact schema — distinct from being on-topic.',
      '',
      SQL_SCHEMA_DOC,
      '',
      entitiesNote,
      '',
      'Respond supported=false for things this schema cannot answer even though they are tennis-' +
        'related: prize money, coaching, equipment/sponsors, injuries, shot/point-by-point stats ' +
        '(serve speed, rally length), WTA/juniors, or anything not represented by these columns. ' +
        'Respond supported=true if the question maps to columns that exist here.',
    ].join('\n'),
    prompt: question,
  })
}
