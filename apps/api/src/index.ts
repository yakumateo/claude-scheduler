import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import { authRoutes } from './routes/auth.routes.js'
import { jobRoutes } from './routes/jobs.routes.js'
import { runMigrations } from './db/migrations.js'
import { startWorker } from './workers/claude.worker.js'

const HOST = process.env.API_HOST ?? '0.0.0.0'
const PORT = parseInt(process.env.API_PORT ?? '3001', 10)

async function bootstrap() {
  // ── 1. Run DB migrations ──────────────────────────────────────────────────
  await runMigrations()

  // ── 2. Create Fastify instance ────────────────────────────────────────────
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
      transport: process.env.NODE_ENV !== 'production'
        ? { target: 'pino-pretty' }
        : undefined,
    },
  })

  // ── 3. Plugins ────────────────────────────────────────────────────────────
  await app.register(cors, {
    origin: process.env.WEB_URL ?? 'http://localhost:3000',
    credentials: true,
  })

  await app.register(jwt, {
    secret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
    sign: { expiresIn: process.env.JWT_EXPIRES_IN ?? '7d' },
  })

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Claude Scheduler API',
        description: 'Schedule AI-powered prompts and receive responses by email or Telegram',
        version: '0.1.0',
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  })

  await app.register(swaggerUi, {
    routePrefix: '/docs',
  })

  // ── 4. Routes ─────────────────────────────────────────────────────────────
  await app.register(authRoutes)
  await app.register(jobRoutes)

  // Health check
  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  }))

  // ── 5. Start BullMQ worker ────────────────────────────────────────────────
  startWorker()

  // ── 6. Start server ───────────────────────────────────────────────────────
  try {
    await app.listen({ host: HOST, port: PORT })
    console.log(`\n🚀 API running at http://${HOST}:${PORT}`)
    console.log(`📖 Docs at     http://${HOST}:${PORT}/docs\n`)
  } catch (err) {
    app.log.error(err)
    process.exit(1)
  }

  // Graceful shutdown
  const shutdown = async () => {
    console.log('Shutting down...')
    await app.close()
    process.exit(0)
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

bootstrap()
