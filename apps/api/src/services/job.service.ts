import { eq, and, desc } from 'drizzle-orm'
import { createId } from '@paralleldrive/cuid2'
import type { CreateJobInput, UpdateJobInput, Schedule } from '@claude-scheduler/shared'
import { db } from '../db/index.js'
import { jobs, jobHistory } from '../db/schema/index.js'
import { claudeQueue } from '../db/queue.js'

export class JobService {
  // ─── Create ──────────────────────────────────────────────────────────────

  async create(userId: string, input: CreateJobInput) {
    const id = createId()
    const now = new Date()

    // Calculate BullMQ delay or repeat options from the schedule
    const bullOptions = scheduleToBullOptions(input.schedule)

    // Insert into DB first (status: scheduled)
    await db.insert(jobs).values({
      id,
      userId,
      name: input.name,
      prompt: input.prompt,
      schedule: JSON.stringify(input.schedule),
      delivery: JSON.stringify(input.delivery),
      status: 'scheduled',
      retryCount: 0,
      createdAt: now,
      updatedAt: now,
    })

    // Add to BullMQ queue
    const bullJob = await claudeQueue.add(
      'run-prompt',
      { jobId: id, userId },
      bullOptions
    )

    // Store BullMQ job ID so we can cancel it later
    await db
      .update(jobs)
      .set({ bullJobId: bullJob.id })
      .where(eq(jobs.id, id))

    return this.findById(userId, id)
  }

  // ─── Read ─────────────────────────────────────────────────────────────────

  async findAll(userId: string) {
    return db
      .select()
      .from(jobs)
      .where(eq(jobs.userId, userId))
      .orderBy(desc(jobs.createdAt))
  }

  async findById(userId: string, jobId: string) {
    const [job] = await db
      .select()
      .from(jobs)
      .where(and(eq(jobs.id, jobId), eq(jobs.userId, userId)))

    return job ?? null
  }

  async getHistory(userId: string, jobId: string) {
    // Verify ownership
    const job = await this.findById(userId, jobId)
    if (!job) return null

    return db
      .select()
      .from(jobHistory)
      .where(eq(jobHistory.jobId, jobId))
      .orderBy(desc(jobHistory.startedAt))
  }

  // ─── Update ───────────────────────────────────────────────────────────────

  async update(userId: string, jobId: string, input: UpdateJobInput) {
    const job = await this.findById(userId, jobId)
    if (!job) return null

    const updateData: Partial<typeof jobs.$inferInsert> = {
      updatedAt: new Date(),
    }

    if (input.name) updateData.name = input.name
    if (input.prompt) updateData.prompt = input.prompt
    if (input.delivery) updateData.delivery = JSON.stringify(input.delivery)

    // If schedule changed, reschedule in BullMQ
    if (input.schedule) {
      updateData.schedule = JSON.stringify(input.schedule)
      updateData.status = 'scheduled'

      // Remove old BullMQ job
      if (job.bullJobId) {
        const oldBullJob = await claudeQueue.getJob(job.bullJobId)
        await oldBullJob?.remove()
      }

      // Add new BullMQ job
      const bullOptions = scheduleToBullOptions(input.schedule)
      const newBullJob = await claudeQueue.add(
        'run-prompt',
        { jobId, userId },
        bullOptions
      )
      updateData.bullJobId = newBullJob.id
    }

    await db.update(jobs).set(updateData).where(eq(jobs.id, jobId))
    return this.findById(userId, jobId)
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async delete(userId: string, jobId: string): Promise<boolean> {
    const job = await this.findById(userId, jobId)
    if (!job) return false

    // Remove from BullMQ
    if (job.bullJobId) {
      const bullJob = await claudeQueue.getJob(job.bullJobId)
      await bullJob?.remove()
    }

    await db.delete(jobs).where(eq(jobs.id, jobId))
    return true
  }

  // ─── Trigger immediately ──────────────────────────────────────────────────

  async triggerNow(userId: string, jobId: string) {
    const job = await this.findById(userId, jobId)
    if (!job) return null

    const bullJob = await claudeQueue.add(
      'run-prompt',
      { jobId, userId },
      { priority: 1 } // Run ASAP
    )

    await db
      .update(jobs)
      .set({ status: 'scheduled', bullJobId: bullJob.id, updatedAt: new Date() })
      .where(eq(jobs.id, jobId))

    return this.findById(userId, jobId)
  }
}

// ─── Helper: convert our Schedule type to BullMQ job options ─────────────────

function scheduleToBullOptions(schedule: Schedule) {
  if (schedule.type === 'once') {
    const runAt = new Date(schedule.runAt).getTime()
    const delay = Math.max(0, runAt - Date.now())
    return { delay }
  }

  // cron
  return {
    repeat: {
      pattern: schedule.expression,
    },
  }
}
