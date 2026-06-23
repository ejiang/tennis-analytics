import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import type { CompleteStructuredOptions, LlmClient } from './types.js'

export function createAnthropicClient(opts: { apiKey: string; model: string }): LlmClient {
  const client = new Anthropic({ apiKey: opts.apiKey })

  return {
    async completeStructured<T>({ system, prompt, schema, schemaName }: CompleteStructuredOptions<T>): Promise<T> {
      const inputSchema = z.toJSONSchema(schema)

      const message = await client.messages.create({
        model: opts.model,
        max_tokens: 2048,
        system,
        messages: [{ role: 'user', content: prompt }],
        tool_choice: { type: 'tool', name: schemaName },
        tools: [
          {
            name: schemaName,
            description: `Submit the ${schemaName} result.`,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            input_schema: inputSchema as any,
          },
        ],
      })

      const toolUse = message.content.find((block) => block.type === 'tool_use')
      if (!toolUse || toolUse.type !== 'tool_use') {
        throw new Error(`Anthropic did not return a ${schemaName} tool call`)
      }

      return schema.parse(toolUse.input)
    },
  }
}
