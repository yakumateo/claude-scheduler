import { z } from 'zod'

// ─── Job schemas ─────────────────────────────────────────────────────────────

export const scheduleSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('once'),
    runAt: z.string().datetime(), // ISO 8601
  }),
  z.object({
    type: z.literal('cron'),
    expression: z.string().min(1), // e.g. "0 8 * * *"
  }),
])

export const deliverySchema = z.object({
  channels: z.array(z.enum(['email', 'telegram', 'webhook'])).min(1),
  email: z.string().email().optional(),
  telegramChatId: z.string().optional(),
  webhookUrl: z.string().url().optional(),
})

export const createJobSchema = z.object({
  name: z.string().min(1).max(100),
  prompt: z.string().min(1).max(4000),
  schedule: scheduleSchema,
  delivery: deliverySchema,
})

export const updateJobSchema = createJobSchema.partial()

export const jobStatusSchema = z.enum([
  'scheduled',
  'running',
  'completed',
  'token_limited',
  'failed',
  'paused',
])

// ─── Inferred types ───────────────────────────────────────────────────────────

export type Schedule = z.infer<typeof scheduleSchema>
export type Delivery = z.infer<typeof deliverySchema>
export type CreateJobInput = z.infer<typeof createJobSchema>
export type UpdateJobInput = z.infer<typeof updateJobSchema>
export type JobStatus = z.infer<typeof jobStatusSchema>

// ─── API response shapes ──────────────────────────────────────────────────────

export interface Job {
  id: string
  userId: string
  name: string
  prompt: string
  schedule: Schedule
  delivery: Delivery
  status: JobStatus
  retryCount: number
  createdAt: number
  updatedAt: number
}

export interface JobHistory {
  id: string
  jobId: string
  startedAt: number
  finishedAt: number | null
  status: 'success' | 'error' | 'token_limited'
  response: string | null
  error: string | null
}

export interface ApiResponse<T> {
  data: T
  meta?: Record<string, unknown>
}

export interface ApiError {
  error: string
  message: string
  statusCode: number
}

// ─── Auth schemas ─────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>

// ─── Delivery channel interface ───────────────────────────────────────────────

export interface DeliveryChannel {
  name: string
  send(payload: {
    to: string
    subject?: string
    body: string
    jobName: string
  }): Promise<void>
}
