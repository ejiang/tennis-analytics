import OpenAI from 'openai'
import { z } from 'zod'
import type { CompleteStructuredOptions, LlmClient } from './types.js'

export function createOpenAiClient(opts: { apiKey: string; model: string; baseUrl?: string }): LlmClient {
  const client = new OpenAI({ apiKey: opts.apiKey, baseURL: opts.baseUrl })

  return {
    async completeStructured<T>({ system, prompt, schema, schemaName }: CompleteStructuredOptions<T>): Promise<T> {
      const jsonSchema = z.toJSONSchema(schema)

      const completion = await client.chat.completions.create({
        model: opts.model,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: schemaName,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            schema: jsonSchema as any,
            strict: true,
          },
        },
      })

      const content = completion.choices[0]?.message?.content
      if (!content) throw new Error('OpenAI did not return structured content')

      return schema.parse(JSON.parse(content))
    },
  }
}
