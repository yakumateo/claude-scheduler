# Claude Scheduler

API that runs Claude prompts on a schedule, once or on a cron expression, and sends the answer by email or Telegram.

> **Status:** backend only. The web dashboard described in the original design was not built.

**Stack:** TypeScript · Fastify · BullMQ · Redis · SQLite with Drizzle · Zod · Vitest · Docker Compose

## How it works

```mermaid
flowchart LR
    U[Client] --> API[Fastify API] --> DB[(SQLite)]
    API --> Q[BullMQ on Redis] --> W[Worker]
    W --> C[Claude API]
    W --> E[Email with Resend]
    W --> T[Telegram bot]
    W --> DB
```

- **Rate limits don't lose jobs.** When Claude answers 429, the worker marks the job as `token_limited`, notifies the user and
  queues it again after a configurable delay, one hour by default.
- **Execution history.** Each run stores its status, answer or error, and tokens used.
- **Per-user jobs** with JWT authentication.
- **Shared schemas.** The API validates requests with the Zod schemas in `packages/shared`.

Design decisions are recorded as [ADRs](docs/decisions), and the full design is in [`docs/architecture.md`](docs/architecture.md).

## Run it locally

You need Docker, an API key for [Claude](https://platform.claude.com/) and, for deliveries, a [Resend](https://resend.com/) key or a
Telegram bot token.

```bash
git clone https://github.com/yakumateo/claude-scheduler.git
cd claude-scheduler
cp .env.example .env     # add your keys and change JWT_SECRET
docker compose up -d     # Redis and API
```

The API listens on `http://localhost:3001`, with OpenAPI docs at `/docs`.

## API

| Method | Path | Description |
|---|---|---|
| `POST` | `/auth/register` · `/auth/login` | Create an account · get a token |
| `GET` `POST` | `/jobs` | List and create jobs |
| `GET` `PATCH` `DELETE` | `/jobs/:id` | Read, update and delete a job |
| `GET` | `/jobs/:id/history` | Past runs |
| `POST` | `/jobs/:id/run` | Run a job now |
| `GET` | `/health` | Health check |

```json
{
  "name": "Daily briefing",
  "prompt": "Give me one distributed systems concept to study today.",
  "schedule": { "type": "cron", "expression": "0 8 * * *" },
  "delivery": { "channels": ["email"], "email": "you@example.com" }
}
```

## Tests

```bash
npm install
npm test
```

## Author

Built by [Yaku Mateo Guzmán](https://github.com/yakumateo) · [MIT License](LICENSE)
