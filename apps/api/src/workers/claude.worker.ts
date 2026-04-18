import { Worker, Job } from 'bullmq'
import { eq } from 'drizzle-orm'
import { createId } from '@paralleldrive/cuid2'
import { db } from '../db/index.js'
import { jobs, jobHistory } from '../db/schema/index.js'
import { redisConnection, QUEUE_NAME, claudeQueue } from '../db/queue.js'
import type { ClaudeJobData } from '../db/queue.js'
import { ClaudeService } from '../services/claude.service.js'
import { EmailService } from '../services/delivery/email.service.js'
import { TelegramService } from '../services/delivery/telegram.service.js'
import type { Delivery } from '@claude-scheduler/shared'

const claude = new ClaudeService()
const email = new EmailService()
const telegram = new TelegramService()

const TOKEN_LIMIT_RETRY_DELAY =
  parseInt(process.env.TOKEN_LIMIT_RETRY_DELAY_MS ?? '3600000', 10) // 1 hour default

export function startWorker() {
  const worker = new Worker<ClaudeJobData>(
    QUEUE_NAME,
    async (bullJob: Job<ClaudeJobData>) => {
      const { jobId, userId } = bullJob.data
      console.log(`[worker] Processing job ${jobId}`)

      // ── 1. Load job from DB ────────────────────────────────────────────────
      const [job] = await db
        .select()
        .from(jobs)
        .where(eq(jobs.id, jobId))

      if (!job) {
        console.warn(`[worker] Job ${jobId} not found in DB, skipping`)
        return
      }

      const delivery: Delivery = JSON.parse(job.delivery)
      const startedAt = new Date()
      const historyId = createId()

      // ── 2. Mark as running ────────────────────────────────────────────────
      await db
        .update(jobs)
        .set({ status: 'running', updatedAt: new Date() })
        .where(eq(jobs.id, jobId))

      try {
        // ── 3. Call Claude ─────────────────────────────────────────────────
        const result = await claude.run(job.prompt)
        const finishedAt = new Date()

        console.log(
          `[worker] Job ${jobId} completed — ` +
          `${result.inputTokens} in / ${result.outputTokens} out tokens`
        )

        // ── 4. Save to history ─────────────────────────────────────────────
        await db.insert(jobHistory).values({
          id: historyId,
          jobId,
          startedAt,
          finishedAt,
          status: 'success',
          response: result.text,
          tokensUsed: result.inputTokens + result.outputTokens,
        })

        // ── 5. Update job status ───────────────────────────────────────────
        // If it's a cron job, set back to 'scheduled'; otherwise 'completed'
        const schedule = JSON.parse(job.schedule)
        const nextStatus = schedule.type === 'cron' ? 'scheduled' : 'completed'

        await db
          .update(jobs)
          .set({ status: nextStatus, retryCount: 0, updatedAt: finishedAt })
          .where(eq(jobs.id, jobId))

        // ── 6. Deliver response ────────────────────────────────────────────
        await dispatchDelivery(delivery, job.name, result.text)

      } catch (err) {
        const finishedAt = new Date()

        // ── Handle token limit (429) ───────────────────────────────────────
        if (ClaudeService.isTokenLimitError(err)) {
          console.warn(`[worker] Job ${jobId} hit token limit — queuing retry`)

          await db.insert(jobHistory).values({
            id: historyId,
            jobId,
            startedAt,
            finishedAt,
            status: 'token_limited',
            error: 'Claude API token limit reached — job queued for retry',
          })

          await db
            .update(jobs)
            .set({
              status: 'token_limited',
              retryCount: job.retryCount + 1,
              updatedAt: finishedAt,
            })
            .where(eq(jobs.id, jobId))

          // Re-queue with a delay (default: 1 hour)
          await claudeQueue.add(
            'run-prompt',
            { jobId, userId },
            {
              delay: TOKEN_LIMIT_RETRY_DELAY,
              attempts: 5,
              backoff: { type: 'exponential', delay: 5000 },
            }
          )

          // Notify user that the job is queued
          await dispatchDelivery(
            delivery,
            job.name,
            `⏳ Your scheduled prompt hit Claude's token limit.\n\nIt has been queued and will retry automatically in ~1 hour.\n\nPrompt: "${job.prompt.slice(0, 200)}${job.prompt.length > 200 ? '…' : ''}"`
          )

          return // Don't throw — we've handled it
        }

        // ── Other errors — let BullMQ retry with backoff ───────────────────
        console.error(`[worker] Job ${jobId} failed:`, err)

        await db.insert(jobHistory).values({
          id: historyId,
          jobId,
          startedAt,
          finishedAt,
          status: 'error',
          error: err instanceof Error ? err.message : String(err),
        })

        await db
          .update(jobs)
          .set({
            status: 'failed',
            retryCount: job.retryCount + 1,
            updatedAt: finishedAt,
          })
          .where(eq(jobs.id, jobId))

        throw err // Re-throw so BullMQ applies its backoff/retry logic
      }
    },
    {
      connection: redisConnection,
      concurrency: 3, // Process up to 3 jobs simultaneously
    }
  )

  worker.on('completed', (job: Job) => {
    console.log(`[worker] ✅ Bull job ${job.id} completed`)
  })

  worker.on('failed', (job: Job | undefined, err: Error) => {
    console.error(`[worker] ❌ Bull job ${job?.id} failed:`, err.message)
  })

  console.log('✅ BullMQ worker started')
  return worker
}

// ─── Dispatch to all configured delivery channels ────────────────────────────

async function dispatchDelivery(delivery: Delivery, jobName: string, body: string) {
  const tasks: Promise<void>[] = []

  if (delivery.channels.includes('email') && delivery.email) {
    tasks.push(
      email
        .send({ to: delivery.email, jobName, body })
        .catch((e) => console.error('[delivery] Email error:', e))
    )
  }

  if (delivery.channels.includes('telegram') && delivery.telegramChatId) {
    tasks.push(
      telegram
        .send({ to: delivery.telegramChatId, jobName, body })
        .catch((e) => console.error('[delivery] Telegram error:', e))
    )
  }

  await Promise.all(tasks)
}
