import { Queue, Worker, QueueEvents } from 'bullmq'
import IORedis from 'ioredis'

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379'

// Shared Redis connection for BullMQ
export const redisConnection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null, // Required by BullMQ
})

redisConnection.on('error', (err: Error) => {
  console.error('Redis connection error:', err)
})

redisConnection.on('connect', () => {
  console.log('✅ Redis connected')
})

// ─── Queue ────────────────────────────────────────────────────────────────────

export const QUEUE_NAME = 'claude-jobs'

export const claudeQueue = new Queue(QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 5000, // 5s initial, then 10s, 20s, 40s, 80s
    },
    removeOnComplete: { count: 100 }, // Keep last 100 completed jobs
    removeOnFail: { count: 200 },     // Keep last 200 failed jobs
  },
})

export const queueEvents = new QueueEvents(QUEUE_NAME, {
  connection: new IORedis(redisUrl, { maxRetriesPerRequest: null }),
})

// ─── Job data shape ───────────────────────────────────────────────────────────

export interface ClaudeJobData {
  jobId: string    // Our DB job ID
  userId: string
}
