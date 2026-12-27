# Architecture — Claude Scheduler

> **Note:** this is the original design. `apps/web` was not built; the API, the worker and the shared package were.

## Overview

Claude Scheduler is a monorepo structured as two applications sharing a common TypeScript package. It follows a straightforward layered architecture: a Next.js frontend for user interaction, a Fastify REST API for business logic, and a BullMQ worker layer for asynchronous job execution.

The system is intentionally simple to self-host — SQLite instead of Postgres, Docker Compose instead of Kubernetes. The goal is a project that a solo developer can run in production on a $5 VPS.

---

## Monorepo structure

```
claude-scheduler/
├── apps/web        Next.js 14 dashboard (App Router)
├── apps/api        Fastify API + BullMQ workers
├── packages/shared Shared types, Zod schemas, utils
└── docs/           Architecture docs and ADRs
```

npm workspaces link the packages together. The `shared` package is built to CommonJS and consumed by both `web` and `api`, ensuring that API contracts (request/response shapes) are validated with the same Zod schemas on both sides.

---

## Request lifecycle — creating a job

```
1. User fills the form in Next.js dashboard
2. React Hook Form validates locally using Zod schema from @claude-scheduler/shared
3. POST /jobs → Fastify API
4. Fastify validates the request body again with the same Zod schema
5. Job is written to SQLite via Drizzle ORM (status: "scheduled")
6. BullMQ job is added to the "claude-jobs" queue with a delay matching the schedule
7. API returns 201 with the job ID
8. Dashboard polls /jobs/:id/status or uses SSE for live updates
```

---

## Job execution lifecycle

```
BullMQ worker picks up the job at scheduled time
  → Fetches job config from SQLite
  → Calls Anthropic SDK (claude-sonnet-4, max_tokens: 2048)
  → On success:
      - Saves response to job_history table
      - Dispatches to delivery channels (email via Resend, Telegram via Bot API)
      - Updates job status: "completed" (or "scheduled" if recurring)
  → On 429 / token limit:
      - Updates status: "token_limited"
      - Re-adds job to queue with delay (default 1h, configurable)
      - Sends "job queued" notification to user
  → On other error:
      - BullMQ retries with exponential backoff (attempts: 5)
      - After max retries, status: "failed", user notified
```

---

## Database schema

Three main tables:

**users** — authentication
```
id          TEXT PRIMARY KEY (CUID)
email       TEXT UNIQUE
password    TEXT (bcrypt hash)
created_at  INTEGER (Unix timestamp)
```

**jobs** — scheduled prompts
```
id              TEXT PRIMARY KEY
user_id         TEXT REFERENCES users(id)
name            TEXT
prompt          TEXT
schedule_type   TEXT  ("once" | "cron")
schedule_value  TEXT  (ISO datetime or cron expression)
delivery_email  TEXT  (nullable)
telegram_chat   TEXT  (nullable)
status          TEXT  ("scheduled" | "running" | "completed" | "token_limited" | "failed")
retry_count     INTEGER DEFAULT 0
created_at      INTEGER
updated_at      INTEGER
```

**job_history** — execution log
```
id          TEXT PRIMARY KEY
job_id      TEXT REFERENCES jobs(id)
started_at  INTEGER
finished_at INTEGER
status      TEXT  ("success" | "error" | "token_limited")
response    TEXT  (Claude's full response)
error       TEXT  (nullable)
```

---

## Key design decisions

See `docs/decisions/` for the full ADR list. Summary:

| Decision | Choice | Why |
|---|---|---|
| API framework | Fastify | 2–3× faster than Express, better TypeScript support, built-in schema validation |
| Queue | BullMQ + Redis | Persistent, repeatable, delay + cron support out of the box |
| Database | SQLite + Drizzle | Zero ops overhead, sufficient for single-user and small teams |
| Email | Resend | Best-in-class developer experience, reliable deliverability |
| Validation | Zod | Shared between frontend and backend via the `shared` package |
| Auth | JWT (stateless) | Simple to implement, no session storage needed |
| Monorepo | npm workspaces | Native, no extra tooling like Turborepo required for this scope |

---

## Scaling considerations

This architecture is intentionally sized for a side project / small team. If usage grows:

- **SQLite → Postgres**: Drizzle supports both drivers, migration is mostly a config change
- **Redis**: Already production-grade; scale BullMQ workers horizontally
- **Delivery channels**: Adding a new channel (Slack, WhatsApp) means adding a service in `api/src/services/delivery/` and a new field in the job schema
- **Multi-tenancy**: The user isolation is already in place; rate limiting and quotas per user would be the next step
