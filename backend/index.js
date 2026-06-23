import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import playersRoutes from './routes/players.js'
import rankingsRoutes from './routes/rankings.js'
import matchesRoutes from './routes/matches.js'
import doublesRoutes from './routes/doubles.js'
import nlqueryRoutes from './routes/nlquery.js'

const fastify = Fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
  },
})

fastify.register(cors, { origin: 'http://localhost:3000' })
fastify.register(playersRoutes)
fastify.register(rankingsRoutes)
fastify.register(matchesRoutes)
fastify.register(doublesRoutes)
fastify.register(nlqueryRoutes)

fastify.listen({ port: 3333 }, (err) => {
  if (err) {
    fastify.log.error(err)
    process.exit(1)
  }
})
