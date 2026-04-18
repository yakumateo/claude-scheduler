import { db } from './index.js'
import { sql } from 'drizzle-orm'

export async function runMigrations() {
  // Create tables if they don't exist
  db.run(sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `)

  db.run(sql`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      prompt TEXT NOT NULL,
      schedule TEXT NOT NULL,
      delivery TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      bull_job_id TEXT,
      retry_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `)

  db.run(sql`
    CREATE TABLE IF NOT EXISTS job_history (
      id TEXT PRIMARY KEY,
      job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
      started_at INTEGER NOT NULL,
      finished_at INTEGER,
      status TEXT NOT NULL,
      response TEXT,
      error TEXT,
      tokens_used INTEGER
    )
  `)

  // Indexes for common queries
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id)`)
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status)`)
  db.run(sql`CREATE INDEX IF NOT EXISTS idx_job_history_job_id ON job_history(job_id)`)

  console.log('✅ Database migrations complete')
}
