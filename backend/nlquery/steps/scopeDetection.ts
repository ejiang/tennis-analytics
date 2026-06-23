import { z } from 'zod'
import { getLlmClient } from '../llm/index.js'
import { DOMAIN_DESCRIPTION } from '../schema/domain.js'

const scopeSchema = z.object({
  in_scope: z.boolean(),
  reason: z.string(),
})

export async function scopeDetection(question: string) {
  const llm = getLlmClient()
  return llm.completeStructured({
    schemaName: 'scope_detection',
    schema: scopeSchema,
    system: [
      "You decide whether a user's question can plausibly be answered using this database:",
      '',
      DOMAIN_DESCRIPTION,
      '',
      'Respond in_scope=true if the question is about ATP men\'s tennis players, rankings, or ' +
        "matches in a way this data could plausibly cover — even if you're not certain the exact " +
        'stat exists (that is checked separately, do not be strict here). Respond in_scope=false ' +
        'only for questions clearly unrelated to tennis, or about a different sport/tour ' +
        '(WTA, juniors, etc).',
    ].join('\n'),
    prompt: question,
  })
}
