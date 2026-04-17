# ADR 001 — Use Fastify as the API framework

**Date**: 2025-04  
**Status**: Accepted

## Context

We need an HTTP server framework for the REST API. The two main candidates for a TypeScript Node.js project are Express and Fastify.

## Decision

Use **Fastify**.

## Reasons

- **Performance**: Fastify benchmarks at 2–3× the throughput of Express for typical JSON workloads. For a scheduler that may handle concurrent job status polls and webhook receipts, this headroom is useful even if not immediately necessary.
- **TypeScript-first**: Fastify's plugin system and route definitions are designed with TypeScript generics, giving us type-safe request/response shapes without extra wrapping.
- **Built-in schema validation**: Fastify integrates with JSON Schema / Zod natively for request validation, reducing boilerplate.
- **Plugin ecosystem**: `@fastify/jwt`, `@fastify/cors`, `@fastify/swagger` are maintained by the core team and work reliably.

## Consequences

- The team needs to learn Fastify's plugin encapsulation model (different from Express middleware).
- Some Express middleware won't work directly, but equivalents exist for everything we need.
