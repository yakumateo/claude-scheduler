# 🕐 Claude Scheduler

<div align="center">

**Schedule AI-powered prompts to run at any time — delivered to your email or Telegram.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Fastify](https://img.shields.io/badge/Fastify-4.x-000000?style=flat-square&logo=fastify&logoColor=white)](https://fastify.dev/)
[![BullMQ](https://img.shields.io/badge/BullMQ-Redis-DC382D?style=flat-square&logo=redis&logoColor=white)](https://docs.bullmq.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](./CONTRIBUTING.md)

[Features](#-features) · [Architecture](#-architecture) · [Quick Start](#-quick-start) · [API Docs](#-api-reference) · [Contributing](#-contributing)

</div>

---

## 🎯 What is Claude Scheduler?

Claude Scheduler lets you compose prompts for Claude (Anthropic's AI) and schedule them to run at a specific time — once or on a recurring schedule. Responses are delivered directly to your **email** or **Telegram**, making it ideal for:

- 📰 **Daily briefings** — "Summarize the top AI news from today"
- 📊 **Weekly reports** — "Analyze my to-dos and suggest priorities"
- 🧠 **Learning reminders** — "Give me a new concept in distributed systems"
- ⏸️ **Token queue** — If your Claude.ai plan runs out of tokens, jobs are automatically queued and retried when your limit resets

---

## ✨ Features

| Feature | Description |
|---|---|
| 🗓️ **Visual Scheduler** | Pick date, time, and recurrence from a clean dashboard |
| 🤖 **Claude Integration** | Runs prompts against `claude-sonnet-4` via official Anthropic SDK |
| 📬 **Email Delivery** | Sends formatted responses via [Resend](https://resend.com) |
| 💬 **Telegram Bot** | Receive answers directly in a Telegram chat |
| 🔁 **Smart Retry** | Failed or token-limited jobs auto-retry with exponential backoff |
| 📋 **History** | Full log of every job — prompt, response, timestamp, status |
| 🔐 **Auth** | JWT-based authentication, per-user job isolation |
| 🐳 **Docker Compose** | One command to run everything locally |

---

## 🏗️ Architecture

```
claude-scheduler/
├── apps/
│   ├── web/                    # Next.js 14 (App Router) dashboard
│   │   ├── app/
│   │   │   ├── (auth)/         # Login / register pages
│   │   │   ├── dashboard/      # Main scheduler UI
│   │   │   └── history/        # Past job results
│   │   └── components/
│   └── api/                    # Fastify REST API
│       ├── src/
│       │   ├── routes/         # HTTP endpoints
│       │   ├── workers/        # BullMQ job processors
│       │   ├── services/       # Business logic
│       │   └── db/             # Drizzle ORM schema & migrations
├── packages/
│   └── shared/                 # Shared TypeScript types & utils
├── docs/
│   ├── architecture.md         # Deep-dive architecture doc
│   └── decisions/              # Architecture Decision Records (ADRs)
├── docker-compose.yml
└── .github/
    └── workflows/              # CI/CD pipelines
```

### Data flow

```
User → Next.js Dashboard → Fastify API → BullMQ Queue (Redis)
                                               ↓
                                        Job Worker runs at scheduled time
                                               ↓
                                      Anthropic SDK (Claude)
                                               ↓
                               ┌──────────────┴──────────────┐
                           Resend (email)           Telegram Bot API
```

---

## 🧰 Tech Stack

### Frontend (`apps/web`)
| Technology | Role |
|---|---|
| [Next.js 14](https://nextjs.org/) | React framework, App Router, Server Components |
| [TypeScript](https://www.typescriptlang.org/) | Type safety across the stack |
| [Tailwind CSS](https://tailwindcss.com/) | Styling |
| [shadcn/ui](https://ui.shadcn.com/) | Accessible component primitives |
| [React Hook Form](https://react-hook-form.com/) | Form management |
| [Zod](https://zod.dev/) | Schema validation (shared with API) |

### Backend (`apps/api`)
| Technology | Role |
|---|---|
| [Fastify](https://fastify.dev/) | High-performance REST API |
| [BullMQ](https://docs.bullmq.io/) | Job queue with scheduling, retries, cron |
| [Redis](https://redis.io/) | BullMQ backing store |
| [Drizzle ORM](https://orm.drizzle.team/) | Type-safe SQL queries |
| [SQLite](https://sqlite.org/) | Lightweight persistent storage |
| [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) | Claude API client |
| [Resend](https://resend.com/) | Transactional email delivery |

---

## 🚀 Quick Start

### Prerequisites
- Node.js ≥ 20
- Docker & Docker Compose
- An [Anthropic API key](https://console.anthropic.com/)
- A [Resend API key](https://resend.com/) (for email delivery)
- A [Telegram Bot token](https://t.me/BotFather) (optional)

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/claude-scheduler.git
cd claude-scheduler
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Auth
JWT_SECRET=your-super-secret-key

# Email (Resend)
RESEND_API_KEY=re_...
EMAIL_FROM=scheduler@yourdomain.com

# Telegram (optional)
TELEGRAM_BOT_TOKEN=123456:ABC...

# Database
DATABASE_URL=./data/scheduler.db

# Redis (used by Docker Compose)
REDIS_URL=redis://localhost:6379
```

### 3. Start with Docker Compose

```bash
docker compose up -d
```

This starts:
- **Redis** on port 6379
- **API** on port 3001
- **Web** on port 3000

### 4. Run database migrations

```bash
npm run db:migrate --workspace=apps/api
```

### 5. Open the dashboard

Visit [http://localhost:3000](http://localhost:3000)

---

## 📡 API Reference

The full OpenAPI spec is available at `http://localhost:3001/docs` when running locally.

### Key endpoints

```
POST   /auth/register          Register a new user
POST   /auth/login             Get a JWT token

GET    /jobs                   List all scheduled jobs
POST   /jobs                   Create a new job
GET    /jobs/:id               Get job details
PATCH  /jobs/:id               Update a job
DELETE /jobs/:id               Delete a job

GET    /jobs/:id/history       Get execution history for a job
POST   /jobs/:id/run           Trigger a job immediately

GET    /health                 Health check
```

### Example: Create a scheduled job

```bash
curl -X POST http://localhost:3001/jobs \
  -H "Authorization: Bearer YOUR_JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily AI briefing",
    "prompt": "Summarize the 3 most important developments in AI from the past 24 hours.",
    "schedule": {
      "type": "cron",
      "expression": "0 8 * * *"
    },
    "delivery": {
      "channels": ["email", "telegram"],
      "email": "you@example.com"
    }
  }'
```

---

## 🔁 Token Queue — how it works

When a job fails because your Claude.ai / API quota is exhausted, the worker catches the `429` error and:

1. Marks the job as `token_limited` in the database
2. Schedules a retry after a configurable delay (default: 1 hour)
3. Sends you a notification so you know the response is queued
4. Retries automatically — up to 5 times with exponential backoff

You can also trigger a manual retry from the dashboard.

---

## 🧪 Running Tests

```bash
# Unit tests
npm run test

# Integration tests (requires Docker)
npm run test:integration

# E2E tests
npm run test:e2e
```

---

## 🤝 Contributing

Contributions are very welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a PR.

Quick contribution guide:
1. Fork the repo
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit using [Conventional Commits](https://www.conventionalcommits.org/): `feat: add webhook delivery channel`
4. Push and open a Pull Request

---

## 📄 License

MIT — see [LICENSE](./LICENSE) for details.

---

<div align="center">
  Built with ☕ and the <a href="https://www.anthropic.com/">Anthropic API</a>
</div>
