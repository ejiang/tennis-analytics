import type { FastifyInstance } from 'fastify'
import { runPipeline } from '../nlquery/pipeline.js'

export default async function nlqueryRoutes(fastify: FastifyInstance) {
  fastify.post('/nlquery', async (req, reply) => {
    const { question } = req.body as { question?: string }
    if (!question || !question.trim()) {
      return reply.code(400).send({ error: 'question is required' })
    }

    try {
      const result = await runPipeline(question.trim())
      return result
    } catch (err) {
      fastify.log.error(err)
      return reply.code(500).send({ status: 'error', message: 'Internal error processing question' })
    }
  })
}
