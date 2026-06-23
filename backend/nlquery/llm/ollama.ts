import { z } from 'zod'
import type { CompleteStructuredOptions, LlmClient } from './types.js'

export function createOllamaClient(opts: { baseUrl: string; model: string }): LlmClient {
  return {
    async completeStructured<T>({ system, prompt, schema, schemaName }: CompleteStructuredOptions<T>): Promise<T> {
      const format = z.toJSONSchema(schema)

      const res = await fetch(`${opts.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: opts.model,
          stream: false,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: prompt },
          ],
          format,
        }),
      })

      if (!res.ok) {
        throw new Error(`Ollama request failed: ${res.status} ${await res.text()}`)
      }

      const body = await res.json() as { message: { content: string } }
      const parsed = JSON.parse(body.message.content)
      return schema.parse(parsed)
    },
  }
}
