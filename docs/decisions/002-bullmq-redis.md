# ADR 002 — Use BullMQ + Redis for job scheduling

**Date**: 2025-04  
**Status**: Accepted

## Context

The core feature of this project is running prompts at a scheduled time, with retries and cron support. We evaluated three approaches:

1. **node-cron / setInterval in-process**: Simple but not persistent. A server restart loses all scheduled jobs.
2. **Database polling loop**: Poll SQLite every minute, run due jobs. Simple, but imprecise and wastes DB reads.
3. **BullMQ + Redis**: A proper job queue with built-in delay, cron, priority, retries, and a UI.

## Decision

Use **BullMQ backed by Redis**.

## Reasons

- **Persistence**: Jobs survive server restarts — they live in Redis, not in memory.
- **Delay & cron**: BullMQ supports `delay` (run in N ms) and `repeat` (cron expression) natively.
- **Retries with backoff**: Built-in exponential backoff for failed jobs — critical for handling 429 token-limit errors gracefully.
- **Observability**: Bull Board UI lets us inspect the queue, retry failed jobs, and see job history without custom tooling.
- **Horizontal scaling**: Multiple workers can consume from the same queue if we ever need to scale.

## Consequences

- Adds Redis as a dependency. Mitigated by including Redis in Docker Compose so local setup remains one command.
- Slightly more complex local dev setup than a pure in-process approach.
- Workers must be idempotent — if a job is picked up twice (rare edge case), it should not double-send. We handle this with a `running` status lock in SQLite.
