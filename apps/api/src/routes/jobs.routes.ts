import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { createJobSchema, updateJobSchema } from '@claude-scheduler/shared'
import { JobService } from '../services/job.service.js'

const jobService = new JobService()

export async function jobRoutes(app: FastifyInstance) {
  // All job routes require authentication
  app.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify()
    } catch {
      return reply.status(401).send({
        error: 'unauthorized',
        message: 'Valid JWT token required',
        statusCode: 401,
      })
    }
  })

  // ── GET /jobs ─────────────────────────────────────────────────────────────
  app.get('/jobs', async (req: FastifyRequest) => {
    const userId = (req.user as { sub: string }).sub
    const list = await jobService.findAll(userId)
    return { data: list }
  })

  // ── POST /jobs ────────────────────────────────────────────────────────────
  app.post('/jobs', async (req: FastifyRequest, reply: FastifyReply) => {
    const userId = (req.user as { sub: string }).sub

    const parsed = createJobSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'validation_error',
        message: parsed.error.issues[0]?.message ?? 'Invalid input',
        statusCode: 400,
      })
    }

    const job = await jobService.create(userId, parsed.data)
    return reply.status(201).send({ data: job })
  })

  // ── GET /jobs/:id ─────────────────────────────────────────────────────────
  app.get<{ Params: { id: string } }>('/jobs/:id', async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const userId = (req.user as { sub: string }).sub
    const job = await jobService.findById(userId, req.params.id)

    if (!job) {
      return reply.status(404).send({
        error: 'not_found',
        message: 'Job not found',
        statusCode: 404,
      })
    }

    return { data: job }
  })

  // ── PATCH /jobs/:id ───────────────────────────────────────────────────────
  app.patch<{ Params: { id: string } }>('/jobs/:id', async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const userId = (req.user as { sub: string }).sub

    const parsed = updateJobSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'validation_error',
        message: parsed.error.issues[0]?.message ?? 'Invalid input',
        statusCode: 400,
      })
    }

    const job = await jobService.update(userId, req.params.id, parsed.data)
    if (!job) {
      return reply.status(404).send({
        error: 'not_found',
        message: 'Job not found',
        statusCode: 404,
      })
    }

    return { data: job }
  })

  // ── DELETE /jobs/:id ──────────────────────────────────────────────────────
  app.delete<{ Params: { id: string } }>('/jobs/:id', async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const userId = (req.user as { sub: string }).sub
    const deleted = await jobService.delete(userId, req.params.id)

    if (!deleted) {
      return reply.status(404).send({
        error: 'not_found',
        message: 'Job not found',
        statusCode: 404,
      })
    }

    return reply.status(204).send()
  })

  // ── GET /jobs/:id/history ─────────────────────────────────────────────────
  app.get<{ Params: { id: string } }>('/jobs/:id/history', async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const userId = (req.user as { sub: string }).sub
    const history = await jobService.getHistory(userId, req.params.id)

    if (!history) {
      return reply.status(404).send({
        error: 'not_found',
        message: 'Job not found',
        statusCode: 404,
      })
    }

    return { data: history }
  })

  // ── POST /jobs/:id/run ────────────────────────────────────────────────────
  app.post<{ Params: { id: string } }>('/jobs/:id/run', async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const userId = (req.user as { sub: string }).sub
    const job = await jobService.triggerNow(userId, req.params.id)

    if (!job) {
      return reply.status(404).send({
        error: 'not_found',
        message: 'Job not found',
        statusCode: 404,
      })
    }

    return reply.status(202).send({
      data: job,
      meta: { message: 'Job queued for immediate execution' },
    })
  })
}
