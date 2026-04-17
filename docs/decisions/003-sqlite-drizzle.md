# ADR 003 — Use SQLite + Drizzle ORM

**Date**: 2025-04  
**Status**: Accepted

## Context

We need persistent storage for users, jobs, and execution history.

## Decision

Use **SQLite** as the database and **Drizzle ORM** as the query layer.

## Reasons

**SQLite**:
- Zero infrastructure — no separate database process to manage locally or in production.
- Sufficient for the expected load: a personal scheduler or small team won't exceed SQLite's practical limits (tens of thousands of rows, single-digit concurrent writes).
- Easy to back up: it's a single file.
- Supported natively in Node.js via `better-sqlite3`.

**Drizzle ORM**:
- Type-safe query builder — schema defined in TypeScript, queries return typed results.
- Lightweight: no "magic" like Prisma's code generation, no heavyweight ORM patterns.
- Supports both SQLite and Postgres drivers — if we migrate to Postgres later, it's mostly a config change.
- Migration tooling (`drizzle-kit`) is simple and predictable.

## Consequences

- SQLite is not suitable for high write concurrency (WAL mode helps but has limits). If the project grows to hundreds of concurrent users, we migrate to Postgres — Drizzle makes this straightforward.
- No native JSON column support in SQLite (we store JSON as TEXT and parse it).
