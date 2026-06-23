import { createAnthropicClient } from './anthropic.js'
import { createOllamaClient } from './ollama.js'
import { createOpenAiClient } from './openai.js'
import type { LlmClient } from './types.js'

let cached: LlmClient | null = null

export function getLlmClient(): LlmClient {
  if (cached) return cached

  const provider = process.env.LLM_PROVIDER ?? 'anthropic'

  if (provider === 'anthropic') {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic')
    cached = createAnthropicClient({
      apiKey,
      model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6',
    })
  } else if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) throw new Error('OPENAI_API_KEY is required when LLM_PROVIDER=openai')
    cached = createOpenAiClient({
      apiKey,
      model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
      baseUrl: process.env.OPENAI_BASE_URL || undefined,
    })
  } else if (provider === 'ollama') {
    cached = createOllamaClient({
      baseUrl: process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434',
      model: process.env.OLLAMA_MODEL ?? 'qwen2.5',
    })
  } else {
    throw new Error(`Unknown LLM_PROVIDER: ${provider}`)
  }

  return cached
}

export type { LlmClient } from './types.js'
