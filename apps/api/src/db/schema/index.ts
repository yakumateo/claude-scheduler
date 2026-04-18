import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
})

// ─── Jobs ─────────────────────────────────────────────────────────────────────

export const jobs = sqliteTable('jobs', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  prompt: text('prompt').notNull(),
  // JSON-serialised Schedule object
  schedule: text('schedule').notNull(),
  // JSON-serialised Delivery object
  delivery: text('delivery').notNull(),
  status: text('status', {
    enum: ['scheduled', 'running', 'completed', 'token_limited', 'failed', 'paused'],
  })
    .notNull()
    .default('scheduled'),
  // BullMQ job ID so we can cancel/update it
  bullJobId: text('bull_job_id'),
  retryCount: integer('retry_count').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
})

// ─── Job history ──────────────────────────────────────────────────────────────

export const jobHistory = sqliteTable('job_history', {
  id: text('id').primaryKey(),
  jobId: text('job_id')
    .notNull()
    .references(() => jobs.id, { onDelete: 'cascade' }),
  startedAt: integer('started_at', { mode: 'timestamp' }).notNull(),
  finishedAt: integer('finished_at', { mode: 'timestamp' }),
  status: text('status', {
    enum: ['success', 'error', 'token_limited'],
  }).notNull(),
  response: text('response'),
  error: text('error'),
  tokensUsed: integer('tokens_used'),
})

// ─── Types inferred from schema ───────────────────────────────────────────────

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert

export type Job = typeof jobs.$inferSelect
export type NewJob = typeof jobs.$inferInsert

export type JobHistoryEntry = typeof jobHistory.$inferSelect
export type NewJobHistoryEntry = typeof jobHistory.$inferInsert
