import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import bcrypt from 'bcryptjs'
import { createId } from '@paralleldrive/cuid2'
import { eq } from 'drizzle-orm'
import { loginSchema, registerSchema } from '@claude-scheduler/shared'
import { db } from '../db/index.js'
import { users } from '../db/schema/index.js'

export async function authRoutes(app: FastifyInstance) {
  // ── POST /auth/register ───────────────────────────────────────────────────
  app.post('/auth/register', async (req: FastifyRequest, reply: FastifyReply) => {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'validation_error',
        message: parsed.error.issues[0]?.message ?? 'Invalid input',
        statusCode: 400,
      })
    }

    const { email, password } = parsed.data

    // Check if email already exists
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))

    if (existing) {
      return reply.status(409).send({
        error: 'email_taken',
        message: 'An account with this email already exists',
        statusCode: 409,
      })
    }

    const hashed = await bcrypt.hash(password, 12)
    const id = createId()

    await db.insert(users).values({
      id,
      email,
      password: hashed,
      createdAt: new Date(),
    })

    const token = app.jwt.sign({ sub: id, email })

    return reply.status(201).send({
      data: { token, userId: id, email },
    })
  })

  // ── POST /auth/login ──────────────────────────────────────────────────────
  app.post('/auth/login', async (req: FastifyRequest, reply: FastifyReply) => {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'validation_error',
        message: parsed.error.issues[0]?.message ?? 'Invalid input',
        statusCode: 400,
      })
    }

    const { email, password } = parsed.data

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))

    if (!user) {
      return reply.status(401).send({
        error: 'invalid_credentials',
        message: 'Invalid email or password',
        statusCode: 401,
      })
    }

    const valid = await bcrypt.compare(password, user.password)
    if (!valid) {
      return reply.status(401).send({
        error: 'invalid_credentials',
        message: 'Invalid email or password',
        statusCode: 401,
      })
    }

    const token = app.jwt.sign({ sub: user.id, email: user.email })

    return reply.send({
      data: { token, userId: user.id, email: user.email },
    })
  })
}
