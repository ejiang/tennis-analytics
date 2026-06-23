import type { ZodType } from 'zod'

export interface CompleteStructuredOptions<T> {
  system: string
  prompt: string
  schema: ZodType<T>
  schemaName: string
}

export interface LlmClient {
  completeStructured<T>(opts: CompleteStructuredOptions<T>): Promise<T>
}
